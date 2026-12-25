/** Proves the database itself refuses to change or delete audit entries. */
import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';
import { auditEvents, type DatabaseConnection } from '../src/index.ts';
import { createTestDatabase } from '../src/testing/index.ts';

let connection: DatabaseConnection;

beforeAll(async () => {
  connection = await createTestDatabase(inject('postgresUrl'));
  await connection.database.insert(auditEvents).values({ action: 'sign_in.refused' });
});

afterAll(() => connection.close());

describe('audit_events', () => {
  it.each([
    ['update', sql`UPDATE audit_events SET action = 'sign_out'`],
    ['delete', sql`DELETE FROM audit_events`],
    ['truncate', sql`TRUNCATE audit_events`],
  ])('refuses %s', async (_operation, statement) => {
    await expect(connection.database.execute(statement)).rejects.toMatchObject({
      cause: { message: 'audit_events is append-only' },
    });
    expect(await connection.database.$count(auditEvents)).toBe(1);
  });
});
