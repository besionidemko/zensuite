/** Shared safeguards for changing an account: permission, locking, version and last Admin. */
import { and, eq, ne, sql } from 'drizzle-orm';
import type { ManagedUser } from '@zensuite/contracts';
import { userRoles, users, type Database } from '@zensuite/db';
import { requirePermission } from '../access/is-permitted.ts';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';
import { managedUserColumns, toManagedUser, type ManagedUserRow } from './managed-user.ts';

/** Any fixed number works, as long as every account change uses the same one. */
const ACCOUNT_CHANGE_LOCK_ID = 7_361_841;

type AccountChange = {
  userId: string;
  version: number;
  apply: (database: Database, account: ManagedUserRow) => Promise<void>;
};

async function loadAccount(database: Database, userId: string) {
  const [account] = await database
    .select(managedUserColumns)
    .from(users)
    .where(eq(users.id, userId));
  if (!account) throw new DomainError('not_found', 'This person does not exist.');
  return account;
}

export async function changeAccount(
  { database, actor, publish }: ActorContext,
  { userId, version, apply }: AccountChange,
): Promise<ManagedUser> {
  requirePermission(actor, 'manage_users');
  if (userId === actor.userId) {
    throw new DomainError(
      'own_account_locked',
      'Ask another administrator to change your account.',
    );
  }

  const changed = await database.transaction(async (transaction) => {
    // One change at a time, so two Admins cannot remove each other in the same moment.
    await transaction.execute(sql`SELECT pg_advisory_xact_lock(${ACCOUNT_CHANGE_LOCK_ID})`);

    const account = await loadAccount(transaction, userId);
    if (account.version !== version) {
      throw new DomainError(
        'stale_version',
        'Someone else changed this account. Review the latest version and try again.',
      );
    }
    await apply(transaction, account);
    await transaction
      .update(users)
      .set({ version: version + 1, updatedAt: new Date() })
      .where(eq(users.id, userId));
    return toManagedUser(await loadAccount(transaction, userId));
  });
  publish({ accessChangedFor: userId });
  return changed;
}

/** Call before taking the Admin role, or access, away from an account. */
export async function requireAnotherActiveAdmin(database: Database, userId: string) {
  const [otherAdmin] = await database
    .select({ id: users.id })
    .from(users)
    .innerJoin(userRoles, eq(userRoles.userId, users.id))
    .where(and(eq(userRoles.role, 'admin'), eq(users.status, 'active'), ne(users.id, userId)))
    .limit(1);
  if (!otherAdmin) {
    throw new DomainError('last_admin', 'ZenSuite needs at least one active administrator.');
  }
}
