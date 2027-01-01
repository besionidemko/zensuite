/** Hands a week over to the approver, which locks it. */
import { eq, sql } from 'drizzle-orm';
import { dayIn, weekEndOf, weekStartOf, type SubmitTimesheet } from '@zensuite/contracts';
import { runningTimers, timesheets } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';
import { findApprover } from './approvers.ts';
import { readOwnTimesheet } from './read-timesheet.ts';
import {
  changeOwnTime,
  futureTime,
  isLocked,
  lockWeek,
  timesheetLocked,
  type OwnTimeScope,
} from './week-access.ts';

/** A timer that began in this week would add time to it after it was submitted. */
async function requireNoTimerIn(scope: OwnTimeScope, weekStart: string) {
  const [timer] = await scope.transaction
    .select({ startedAt: runningTimers.startedAt })
    .from(runningTimers)
    .where(eq(runningTimers.userId, scope.userId));
  if (timer && dayIn(scope.timeZone, timer.startedAt) <= weekEndOf(weekStart)) {
    throw new DomainError('timer_running', 'Stop your timer before you submit this week.');
  }
}

export async function submitTimesheet(
  context: ActorContext,
  { weekStart, version }: SubmitTimesheet,
) {
  await changeOwnTime(context, async (scope) => {
    const { transaction, announce, settings, userId, now, today } = scope;
    if (weekStartOf(weekStart, settings.weekStartsOn) !== weekStart) {
      throw new DomainError('invalid_request', 'This is not the first day of a week.');
    }
    if (weekStart > today) throw futureTime();
    const week = await lockWeek(transaction, userId, weekStart);
    if (isLocked(week)) throw timesheetLocked();
    if (week.version !== version) {
      throw new DomainError(
        'stale_version',
        'This week changed on another device. Check it again.',
      );
    }
    await requireNoTimerIn(scope, weekStart);
    const approver = await findApprover(transaction, userId);
    if (!approver) {
      throw new DomainError('no_approver', 'Nobody can approve your time yet.');
    }
    await transaction
      .update(timesheets)
      .set({
        ...{ status: 'submitted', submittedAt: now, comment: '' },
        ...{ decidedAt: null, decidedBy: null },
        version: sql`${timesheets.version} + 1`,
      })
      .where(eq(timesheets.id, week.id));
    announce({ audience: { userId: approver.id }, event: { type: 'approvals.changed' } });
  });
  return readOwnTimesheet(context, weekStart);
}
