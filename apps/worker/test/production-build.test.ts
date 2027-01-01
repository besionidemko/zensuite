/** Starts the built bundle on its own, as the production image does, and lets it make files. */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { cp, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { RedisContainer } from '@testcontainers/redis';
import { expect, inject, it, onTestFinished, vi } from 'vitest';
import { exportFormats } from '@zensuite/contracts';
import { reportExports, users, type DatabaseConnection } from '@zensuite/db';
import { createTestDatabase } from '@zensuite/db/testing';
import { S3Storage } from '@zensuite/integrations/storage';
import { startStorage } from '@zensuite/integrations/storage/testing';

/** Copied away from the project, so nothing outside the bundle can help it. */
async function copyBuild() {
  const directory = await mkdtemp(join(tmpdir(), 'zensuite-worker-'));
  onTestFinished(() => rm(directory, { recursive: true, maxRetries: 5 }));
  await cp(join(import.meta.dirname, '../dist'), directory, { recursive: true });
  await writeFile(join(directory, 'package.json'), '{ "type": "module" }');
  return directory;
}

async function requestExports({ database }: DatabaseConnection) {
  const [person] = await database
    .insert(users)
    .values({ email: 'test@zentech.example', fullName: 'Çlirim Duka' })
    .returning();
  await database.insert(reportExports).values(
    exportFormats.map((format) => ({
      userId: person?.id ?? '',
      format,
      storageKey: format,
      report: {
        kind: 'entries' as const,
        groupBy: 'person' as const,
        from: '2026-12-01',
        to: '2026-12-31',
      },
    })),
  );
}

it('makes every kind of export file with nothing but the bundle', async () => {
  const [directory, redis, storage, connection] = await Promise.all([
    copyBuild(),
    new RedisContainer('redis:8-alpine').start(),
    startStorage(),
    createTestDatabase(inject('postgresUrl')),
  ]);
  onTestFinished(async () => {
    await Promise.all([connection.close(), redis.stop(), storage.stop()]);
  });
  await requestExports(connection);

  const { options } = storage;
  const worker = spawn(process.execPath, [join(directory, 'main.js')], {
    cwd: directory,
    env: {
      NODE_ENV: 'production',
      DATABASE_URL: connection.url,
      REDIS_URL: redis.getConnectionUrl(),
      STORAGE_ENDPOINT: options.endpoint,
      STORAGE_PUBLIC_URL: options.publicUrl,
      STORAGE_BUCKET: options.bucket,
      STORAGE_ACCESS_KEY: options.accessKeyId,
      STORAGE_SECRET_KEY: options.secretAccessKey,
    },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  onTestFinished(async () => {
    worker.kill();
    if (worker.exitCode === null && worker.signalCode === null) await once(worker, 'exit');
  });

  const files = new S3Storage(options);
  await vi.waitFor(
    async () => {
      const exports = await connection.database.select().from(reportExports);
      expect(exports.map(({ status }) => status)).toEqual(exportFormats.map(() => 'ready'));
    },
    { timeout: 30_000, interval: 250 },
  );
  for (const format of exportFormats) {
    expect((await files.describe(format))?.size).toBeGreaterThan(0);
  }
}, 120_000);
