/** Gives each test file its own empty, migrated database so files can run in parallel. */
import { randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { connectDatabase } from '../client.ts';
import { TEMPLATE_DATABASE } from './template.ts';

export async function createTestDatabase(templateUrl: string) {
  const name = `test_${randomUUID().replaceAll('-', '')}`;
  const maintenanceUrl = new URL(templateUrl);
  maintenanceUrl.pathname = '/postgres';

  const client = new Client({ connectionString: maintenanceUrl.href });
  await client.connect();
  try {
    await client.query(`CREATE DATABASE ${name} TEMPLATE ${TEMPLATE_DATABASE}`);
  } finally {
    await client.end();
  }

  const url = new URL(templateUrl);
  url.pathname = `/${name}`;
  return { url: url.href, ...connectDatabase({ url: url.href }) };
}
