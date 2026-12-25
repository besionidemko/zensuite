/** The company directory: active colleagues, open to every signed-in person. */
import { and, eq } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { Page, PeopleQuery, Person } from '@zensuite/contracts';
import { users } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { encodeCursor, toPage } from '../cursor.ts';
import { afterNameCursor, byName, matchesNameOrEmail } from './name-order.ts';

const managers = alias(users, 'managers');

export async function listPeople(
  { database }: ActorContext,
  query: PeopleQuery,
): Promise<Page<Person>> {
  const rows = await database
    .select({
      id: users.id,
      fullName: users.fullName,
      email: users.email,
      jobTitle: users.jobTitle,
      manager: { id: managers.id, fullName: managers.fullName },
    })
    .from(users)
    .leftJoin(managers, eq(managers.id, users.managerId))
    .where(
      and(
        eq(users.status, 'active'),
        matchesNameOrEmail(query.search),
        afterNameCursor(query.cursor),
      ),
    )
    .orderBy(...byName)
    .limit(query.limit + 1);

  return toPage(
    rows,
    query.limit,
    (row) => row,
    (row) => encodeCursor([row.fullName, row.id]),
  );
}
