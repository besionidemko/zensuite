/** Command that fills a local database with sample people and projects. Refuses to run in production. */
import { connectDatabase } from '../client.ts';
import { seedDatabase } from '../seed/index.ts';
import { requireDatabaseUrl } from './database-url.ts';

if (process.env.NODE_ENV === 'production') {
  throw new Error('Sample data must not be written to a production database.');
}

const connection = connectDatabase({ url: requireDatabaseUrl() });
try {
  const { people, projects } = await seedDatabase(connection.database);
  console.log(
    `Sample data ready: ${String(people)} people and ${String(projects)} projects added.`,
  );
} finally {
  await connection.close();
}
