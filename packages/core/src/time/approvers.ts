/** Decides who approves for whom: the manager, or the configured fallback approver. */
import { eq, sql } from 'drizzle-orm';
import type { PersonReference } from '@zensuite/contracts';
import { users, type Database } from '@zensuite/db';

/**
 * For queries on `users`. Nobody when there is no manager and no valid fallback, or when
 * people would approve for themselves. The outer table is written out by name, because
 * a query on one table would leave the name away and mix it up with the tables in here.
 */
export const approverIdColumn = sql<string | null>`NULLIF(COALESCE(
  (SELECT manager.id FROM users manager
    WHERE manager.id = "users"."manager_id" AND manager.status = 'active'),
  (SELECT fallback.id FROM time_settings settings
    JOIN users fallback ON fallback.id = settings.fallback_approver_id
    JOIN user_roles role ON role.user_id = fallback.id AND role.role = 'manager'
    WHERE fallback.status = 'active')
), "users"."id")`;

export async function findApprover(
  database: Database,
  personId: string,
): Promise<PersonReference | null> {
  const approverOfPerson = database
    .select({ id: approverIdColumn })
    .from(users)
    .where(eq(users.id, personId));
  const [approver] = await database
    .select({ id: users.id, fullName: users.fullName })
    .from(users)
    .where(eq(users.id, approverOfPerson));
  return approver ?? null;
}

/** Everyone this person approves for, also people who left and still have open weeks. */
export async function findPeopleApprovedBy(database: Database, approverId: string) {
  const rows = await database
    .select({ id: users.id })
    .from(users)
    .where(sql`${approverIdColumn} = ${approverId}::uuid`);
  return rows.map(({ id }) => id);
}
