/** Starts disposable databases with sample data, and file storage, then runs the browser tests against them. */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { RedisContainer } from '@testcontainers/redis';
import { connectDatabase } from '@zensuite/db';
import { migrateDatabase } from '@zensuite/db/migrate';
import { seedDatabase } from '@zensuite/db/seed';
import { startStorage } from '@zensuite/integrations/storage/testing';

const migrationsFolder = join(import.meta.dirname, '../../packages/db/migrations');
const playwrightCli = createRequire(import.meta.url).resolve('@playwright/test/cli');

async function prepareDatabase(url: string) {
  await migrateDatabase(url, migrationsFolder);
  const connection = connectDatabase({ url });
  await seedDatabase(connection.database);
  await connection.close();
}

async function runPlaywright(environment: Record<string, string>) {
  const tests = spawn(process.execPath, [playwrightCli, 'test', ...process.argv.slice(2)], {
    cwd: join(import.meta.dirname, '..'),
    env: { ...process.env, ...environment },
    stdio: 'inherit',
  });
  const [exitCode] = (await once(tests, 'exit')) as [number | null];
  return exitCode ?? 1;
}

const [postgres, redis, storage] = await Promise.all([
  new PostgreSqlContainer('postgres:18-alpine').start(),
  new RedisContainer('redis:8-alpine').start(),
  startStorage(),
]);
try {
  await prepareDatabase(postgres.getConnectionUri());
  process.exitCode = await runPlaywright({
    DATABASE_URL: postgres.getConnectionUri(),
    REDIS_URL: redis.getConnectionUrl(),
    STORAGE_ENDPOINT: storage.options.endpoint,
    STORAGE_PUBLIC_URL: storage.options.publicUrl,
    STORAGE_BUCKET: storage.options.bucket,
    STORAGE_ACCESS_KEY: storage.options.accessKeyId,
    STORAGE_SECRET_KEY: storage.options.secretAccessKey,
  });
} finally {
  await Promise.all([postgres.stop(), redis.stop(), storage.stop()]);
}
