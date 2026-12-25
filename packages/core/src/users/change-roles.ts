/** Replaces a person's elevated roles. */
import { eq } from 'drizzle-orm';
import type { ChangeRoles, ElevatedRole, ManagedUser } from '@zensuite/contracts';
import { userRoles, users, type Database } from '@zensuite/db';
import { recordAuditEvent } from '../audit/record-audit-event.ts';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';
import { changeAccount, requireAnotherActiveAdmin } from './account-change.ts';

async function requireNoDirectReports(database: Database, userId: string) {
  if ((await database.$count(users, eq(users.managerId, userId))) > 0) {
    throw new DomainError(
      'has_direct_reports',
      'Give this person’s direct reports a new manager before removing the Manager role.',
    );
  }
}

export async function changeRoles(
  context: ActorContext,
  userId: string,
  change: ChangeRoles,
): Promise<ManagedUser> {
  const roles: ElevatedRole[] = [...new Set(change.roles)].sort();

  return changeAccount(context, {
    userId,
    version: change.version,
    apply: async (database, account) => {
      const isRemoving = (role: ElevatedRole) =>
        account.roles.includes(role) && !roles.includes(role);
      if (isRemoving('admin')) await requireAnotherActiveAdmin(database, userId);
      if (isRemoving('manager')) await requireNoDirectReports(database, userId);

      await database.delete(userRoles).where(eq(userRoles.userId, userId));
      if (roles.length > 0) {
        await database.insert(userRoles).values(roles.map((role) => ({ userId, role })));
      }
      await recordAuditEvent(database, {
        action: 'user.roles_changed',
        requestId: context.requestId,
        actorId: context.actor.userId,
        targetUserId: userId,
        before: { roles: account.roles },
        after: { roles },
      });
    },
  });
}
