/** Lists every account with its roles and status, for administrators. */
import { and, eq, exists, sql } from 'drizzle-orm';
import type { ElevatedRole, ManagedUser, ManagedUsersQuery, Page } from '@zensuite/contracts';
import { userRoles, users, type Database } from '@zensuite/db';
import { requirePermission } from '../access/is-permitted.ts';
import type { ActorContext } from '../context.ts';
import { encodeCursor, toPage } from '../cursor.ts';
import { managedUserColumns, toManagedUser } from './managed-user.ts';
import { afterNameCursor, byName, matchesNameOrEmail } from './name-order.ts';

function hasRole(database: Database, role: ElevatedRole) {
  return exists(
    database
      .select({ found: sql`1` })
      .from(userRoles)
      .where(and(eq(userRoles.userId, users.id), eq(userRoles.role, role))),
  );
}

export async function listManagedUsers(
  { database, actor }: ActorContext,
  query: ManagedUsersQuery,
): Promise<Page<ManagedUser>> {
  requirePermission(actor, 'manage_users');

  const rows = await database
    .select(managedUserColumns)
    .from(users)
    .where(
      and(
        query.role ? hasRole(database, query.role) : undefined,
        query.status ? eq(users.status, query.status) : undefined,
        matchesNameOrEmail(query.search),
        afterNameCursor(query.cursor),
      ),
    )
    .orderBy(...byName)
    .limit(query.limit + 1);

  return toPage(rows, query.limit, toManagedUser, (row) => encodeCursor([row.fullName, row.id]));
}
