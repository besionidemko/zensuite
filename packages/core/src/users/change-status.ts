/** Deactivates an account, ending its sessions at once, or activates it again. */
import { eq } from 'drizzle-orm';
import type { ChangeStatus, ManagedUser } from '@zensuite/contracts';
import { sessions, users } from '@zensuite/db';
import { recordAuditEvent } from '../audit/record-audit-event.ts';
import type { ActorContext } from '../context.ts';
import { changeAccount, requireAnotherActiveAdmin } from './account-change.ts';

export async function changeStatus(
  context: ActorContext,
  userId: string,
  { status, version }: ChangeStatus,
): Promise<ManagedUser> {
  return changeAccount(context, {
    userId,
    version,
    apply: async (database, account) => {
      if (status === 'deactivated') {
        await requireAnotherActiveAdmin(database, userId);
        await database.delete(sessions).where(eq(sessions.userId, userId));
      }
      await database.update(users).set({ status }).where(eq(users.id, userId));
      await recordAuditEvent(database, {
        action: status === 'deactivated' ? 'user.deactivated' : 'user.reactivated',
        requestId: context.requestId,
        actorId: context.actor.userId,
        targetUserId: userId,
        before: { status: account.status },
        after: { status },
      });
    },
  });
}
