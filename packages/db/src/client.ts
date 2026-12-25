/** Opens a pooled PostgreSQL connection with the ZenSuite schema attached. */
import { drizzle, type NodePgQueryResultHKT } from 'drizzle-orm/node-postgres';
import type { PgDatabase } from 'drizzle-orm/pg-core';
import { Pool } from 'pg';
import * as schema from './schema/index.ts';

/** The database itself or an open transaction: queries work the same on both. */
export type Database = PgDatabase<NodePgQueryResultHKT, typeof schema>;

export type DatabaseConnection = {
  database: Database;
  close: () => Promise<void>;
};

type ConnectionOptions = {
  url: string;
  maximumConnections?: number;
  onIdleClientError?: (error: Error) => void;
};

export function connectDatabase(options: ConnectionOptions): DatabaseConnection {
  const pool = new Pool({
    connectionString: options.url,
    max: options.maximumConnections ?? 10,
  });
  // Without a listener, a dropped idle connection would crash the process.
  pool.on('error', (error) => options.onIdleClientError?.(error));

  return {
    database: drizzle(pool, { schema }),
    close: () => pool.end(),
  };
}
