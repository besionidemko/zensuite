/** Command that fills a local database with sample people. Refuses to run in production. */
import { connectDatabase } from '../client.ts';
import { seedDatabase } from '../seed.ts';
import { requireDatabaseUrl } from './database-url.ts';

if (process.env.NODE_ENV === 'production') {
  throw new Error('Sample data must not be written to a production database.');
}

const connection = connectDatabase({ url: requireDatabaseUrl() });
try {
  const created = await seedDatabase(connection.database);
  console.log(`Sample data ready: ${String(created)} people added.`);
} finally {
  await connection.close();
}
