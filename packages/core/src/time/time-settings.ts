/** The company's rules for time: reading them, and changing them with an audit entry. */
import { and, eq } from 'drizzle-orm';
import type { SaveTimeSettings, TimeSettings } from '@zensuite/contracts';
import { timesheets, timeSettings, userRoles, users, type Database } from '@zensuite/db';
import { requirePermission } from '../access/is-permitted.ts';
import { recordAuditEvent } from '../audit/record-audit-event.ts';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';
import { loadTimeSettings } from './schedules.ts';

/** Someone who left or is no longer a Manager cannot approve, so they do not count. */
async function findFallbackApprover(database: Database, userId: string | null) {
  if (userId === null) return null;
  const [approver] = await database
    .select({ id: users.id, fullName: users.fullName })
    .from(users)
    .innerJoin(userRoles, and(eq(userRoles.userId, users.id), eq(userRoles.role, 'manager')))
    .where(and(eq(users.id, userId), eq(users.status, 'active')));
  return approver ?? null;
}

export async function getTimeSettings({ database, actor }: ActorContext): Promise<TimeSettings> {
  requirePermission(actor, 'manage_time_settings');
  const { isOnlyRow, fallbackApproverId, ...settings } = await loadTimeSettings(database);
  const [fallbackApprover, weeks] = await Promise.all([
    findFallbackApprover(database, fallbackApproverId),
    database.$count(timesheets),
  ]);
  return { ...settings, fallbackApprover, canChangeWeekStart: weeks === 0 };
}

async function requireValidChange(
  transaction: Database,
  before: { weekStartsOn: string },
  { weekStartsOn, fallbackApproverId }: SaveTimeSettings,
) {
  if (weekStartsOn !== before.weekStartsOn && (await transaction.$count(timesheets)) > 0) {
    throw new DomainError(
      'week_start_in_use',
      'The first day of the week cannot change once time has been recorded.',
    );
  }
  if (fallbackApproverId && !(await findFallbackApprover(transaction, fallbackApproverId))) {
    throw new DomainError('invalid_request', 'The fallback approver must be an active Manager.');
  }
}

export async function saveTimeSettings(
  context: ActorContext,
  { version, ...change }: SaveTimeSettings,
) {
  const { database, actor, requestId } = context;
  requirePermission(actor, 'manage_time_settings');
  await database.transaction(async (transaction) => {
    const [row] = await transaction.select().from(timeSettings).for('update');
    if (row?.version !== version) {
      throw new DomainError(
        'stale_version',
        'Someone else changed the settings. Check them again.',
      );
    }
    const { isOnlyRow, version: _version, ...before } = row;
    await requireValidChange(transaction, before, { ...change, version });
    await transaction.update(timeSettings).set({ ...change, version: version + 1 });
    await recordAuditEvent(transaction, {
      ...{ action: 'time_settings.changed', requestId, actorId: actor.userId },
      before,
      after: change,
    });
  });
  return getTimeSettings(context);
}
