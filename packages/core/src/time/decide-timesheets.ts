/** Approves submitted weeks, one or many at once, or sends one back with a comment. */
import { asc, eq, inArray, sql } from 'drizzle-orm';
import type { ApprovedTimesheets, ApproveTimesheets, RejectTimesheet } from '@zensuite/contracts';
import { timesheets, users, type Database } from '@zensuite/db';
import { isPermitted } from '../access/is-permitted.ts';
import { recordAuditEvent } from '../audit/record-audit-event.ts';
import { commitAndPublish, type Announce } from '../commit-and-publish.ts';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';
import { notifyAboutTime } from '../notifications/notify-about-time.ts';
import { approverIdColumn } from './approvers.ts';
import type { WeekRow } from './week-access.ts';

const timesheetNotFound = () =>
  new DomainError('not_found', 'This timesheet does not exist, or you do not approve it.');

/** Holds the weeks. Any that the actor may not decide about counts as not existing. */
export async function lockWeeksToDecide(
  { actor }: ActorContext,
  transaction: Database,
  ids: string[],
): Promise<WeekRow[]> {
  const rows = await transaction
    .select({ week: timesheets, approverId: approverIdColumn })
    .from(timesheets)
    .innerJoin(users, eq(users.id, timesheets.userId))
    .where(inArray(timesheets.id, ids))
    .orderBy(asc(timesheets.id))
    .for('update', { of: timesheets });
  const mayDecide = rows.every(({ week, approverId }) =>
    isPermitted(actor, 'approve_timesheets', {
      personId: week.userId,
      ...(approverId !== null && { approverId }),
    }),
  );
  if (rows.length !== new Set(ids).size || !mayDecide) throw timesheetNotFound();
  return rows.map(({ week }) => week);
}

type Decision = { status: 'approved' | 'rejected'; comment: string };
type DecisionScope = { transaction: Database; announce: Announce; week: WeekRow };

async function decide(
  { actor, requestId }: ActorContext,
  { transaction, announce, week }: DecisionScope,
  { status, comment }: Decision,
) {
  await transaction
    .update(timesheets)
    .set({
      ...{ status, comment, decidedAt: new Date(), decidedBy: actor.userId },
      version: sql`${timesheets.version} + 1`,
    })
    .where(eq(timesheets.id, week.id));
  await recordAuditEvent(transaction, {
    action: `timesheet.${status}`,
    requestId,
    actorId: actor.userId,
    targetUserId: week.userId,
    before: { weekStart: week.weekStart, status: week.status },
    after: { weekStart: week.weekStart, status, ...(comment && { comment }) },
  });
  await notifyAboutTime(transaction, announce, {
    kind: `timesheet_${status}`,
    userId: week.userId,
    actorId: actor.userId,
    weekStart: week.weekStart,
  });
  announce({ audience: { userId: week.userId }, event: { type: 'time.changed' } });
}

const announceDecided = (announce: Announce, { actor }: ActorContext) =>
  announce({ audience: { userId: actor.userId }, event: { type: 'approvals.changed' } });

/** Skips weeks that changed since the approver looked at them, and approves the others. */
export function approveTimesheets(
  context: ActorContext,
  { timesheets: chosen }: ApproveTimesheets,
): Promise<ApprovedTimesheets> {
  return commitAndPublish(context, async (transaction, announce) => {
    const versions = new Map(chosen.map(({ id, version }) => [id, version]));
    const weeks = await lockWeeksToDecide(context, transaction, [...versions.keys()]);
    const result: ApprovedTimesheets = { approvedIds: [], skippedIds: [] };
    for (const week of weeks) {
      if (week.status !== 'submitted' || week.version !== versions.get(week.id)) {
        result.skippedIds.push(week.id);
        continue;
      }
      const scope = { transaction, announce, week };
      await decide(context, scope, { status: 'approved', comment: '' });
      result.approvedIds.push(week.id);
    }
    announceDecided(announce, context);
    return result;
  });
}

export function rejectTimesheet(
  context: ActorContext,
  timesheetId: string,
  { version, comment }: RejectTimesheet,
) {
  return commitAndPublish(context, async (transaction, announce) => {
    const [week] = await lockWeeksToDecide(context, transaction, [timesheetId]);
    if (!week) throw timesheetNotFound();
    if (week.status !== 'submitted' || week.version !== version) {
      throw new DomainError('stale_version', 'This week is no longer waiting for your decision.');
    }
    await decide(context, { transaction, announce, week }, { status: 'rejected', comment });
    announceDecided(announce, context);
  });
}
