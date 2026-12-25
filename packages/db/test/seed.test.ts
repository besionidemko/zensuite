/** Checks that sample data is complete and that seeding twice adds nothing. */
import { isNull } from 'drizzle-orm';
import { afterAll, beforeAll, expect, inject, it } from 'vitest';
import { users, type DatabaseConnection } from '../src/index.ts';
import { sampleEmail, samplePeople, seedDatabase } from '../src/seed.ts';
import { createTestDatabase } from '../src/testing/index.ts';

let connection: DatabaseConnection;

beforeAll(async () => {
  connection = await createTestDatabase(inject('postgresUrl'));
});

afterAll(() => connection.close());

it('adds everyone once, with only the chief executive lacking a manager', async () => {
  expect(await seedDatabase(connection.database)).toBe(samplePeople.length);
  expect(await seedDatabase(connection.database)).toBe(0);

  const withoutManager = await connection.database
    .select({ fullName: users.fullName })
    .from(users)
    .where(isNull(users.managerId));
  expect(withoutManager).toEqual([{ fullName: 'Arta Hoxha' }]);
});

it('builds plain email addresses from names with diacritics', () => {
  expect(sampleEmail('Çlirim Duka')).toBe('clirim.duka@zentech.example');
});
