/** Reads DATABASE_URL for command-line tools and explains when it is missing. */
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const localEnvironmentFile = join(import.meta.dirname, '../../../../.env');

export function requireDatabaseUrl() {
  if (existsSync(localEnvironmentFile)) process.loadEnvFile(localEnvironmentFile);
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is not set. Copy .env.example to .env, or set it directly.');
  }
  return url;
}
