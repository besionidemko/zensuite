/** Applies pending SQL migrations. A lock keeps two deployments from migrating at once. */
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Client } from 'pg';

/** Any fixed number works, as long as every ZenSuite migration run uses the same one. */
const MIGRATION_LOCK_ID = 7_361_840;

export async function migrateDatabase(url: string, migrationsFolder: string) {
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    await client.query('SELECT pg_advisory_lock($1)', [MIGRATION_LOCK_ID]);
    await migrate(drizzle(client), { migrationsFolder });
  } finally {
    // Closing the connection also releases the lock.
    await client.end();
  }
}
