/** Command that applies pending migrations to DATABASE_URL. */
import { join } from 'node:path';
import { migrateDatabase } from '../migrate.ts';
import { requireDatabaseUrl } from './database-url.ts';

const migrationsFolder =
  process.env.MIGRATIONS_FOLDER ?? join(import.meta.dirname, '../../migrations');

await migrateDatabase(requireDatabaseUrl(), migrationsFolder);
console.log('Database migrations are up to date.');
