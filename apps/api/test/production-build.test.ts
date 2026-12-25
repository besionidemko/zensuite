/** Inspects and starts the built bundle, exactly as the production image runs it. */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { expect, inject, it, onTestFinished } from 'vitest';
import { validEnvironment } from './test-server.ts';

const buildDirectory = join(import.meta.dirname, '../dist');

it('contains no development-only code', async () => {
  const files = (await readdir(buildDirectory)).filter((name) => name.endsWith('.js'));
  expect(files).toContain('main.js');
  for (const file of files) {
    const code = await readFile(join(buildDirectory, file), 'utf8');
    expect(code).not.toContain('development-sign-in');
    expect(code).not.toContain('fake-issuer-key');
  }
});

it('starts on its own and reports that it is ready', async () => {
  const server = spawn(process.execPath, [join(buildDirectory, 'main.js')], {
    env: {
      ...validEnvironment,
      NODE_ENV: 'production',
      LOG_LEVEL: 'info',
      PORT: '0',
      DATABASE_URL: inject('postgresUrl'),
      REDIS_URL: inject('redisUrl'),
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  onTestFinished(async () => {
    server.kill();
    if (server.exitCode === null) await once(server, 'exit');
  });

  let address: string | undefined;
  for await (const line of createInterface(server.stdout)) {
    address = /http:\/\/[\d.]+:\d+/.exec(line)?.[0];
    if (address) break;
  }
  const response = await fetch(`${address ?? 'the server did not start'}/health/ready`);
  expect(response.status).toBe(200);
}, 20_000);
