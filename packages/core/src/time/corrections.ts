/** Changes to approved weeks: asking for one with a reason, and deciding about it. */
import { and, eq, sql } from 'drizzle-orm';
import { weekEndOf, type DecideCorrection, type RequestCorrection } from '@zensuite/contracts';
import { correctedCells, timesheetCorrections, timesheets, type Database } from '@zensuite/db';
import { recordAuditEvent } from '../audit/record-audit-event.ts';
import { commitAndPublish } from '../commit-and-publish.ts';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';
import { notifyAboutTime } from '../notifications/notify-about-time.ts';
import { findApprover } from './approvers.ts';
import { findCellEntries, setCellTotal, type Cell } from './cells.ts';
import { lockWeeksToDecide } from './decide-timesheets.ts';
import { readOwnTimesheet } from './read-timesheet.ts';
import { openRow } from './time-entries.ts';
import {
  changeOwnTime,
  futureTime,
  lockWeek,
  requireDayWithinLimit,
  within,
  type OwnTimeScope,
  type WeekRow,
} from './week-access.ts';

type ChangedCell = Cell & { minutesBefore: number; minutesAfter: number };

const invalidCells = (message: string) => new DomainError('invalid_request', message);

/** Looks up what each cell holds now, and leaves out the ones that stay the same. */
async function compareCells(
  context: ActorContext,
  scope: OwnTimeScope,
  week: WeekRow,
  cells: RequestCorrection['cells'],
) {
  const changed: ChangedCell[] = [];
  const seen = new Set<string>();
  for (const { projectKey, taskKey, day, isBillable, minutes } of cells) {
    if (day < week.weekStart || day > weekEndOf(week.weekStart)) {
      throw invalidCells('A correction can change only days of its own week.');
    }
    if (day > scope.today) throw futureTime();
    const work = await openRow(within(context, scope.transaction), week, { projectKey, taskKey });
    const cell = { ...work, day, isBillable };
    const name = JSON.stringify(cell);
    if (seen.has(name)) throw invalidCells('A correction can change each cell only once.');
    seen.add(name);
    const entries = await findCellEntries(scope.transaction, week, cell);
    const minutesBefore = entries.reduce((sum, entry) => sum + entry.minutes, 0);
    if (minutesBefore !== minutes) changed.push({ ...cell, minutesBefore, minutesAfter: minutes });
  }
  if (changed.length === 0) throw invalidCells('The correction does not change anything.');
  return changed;
}

/** Applies the cells to a locked week. The setting ends together with the transaction. */
async function applyCells(transaction: Database, week: WeekRow, cells: ChangedCell[]) {
  await transaction.execute(
    sql`SELECT set_config('zensuite.corrected_timesheet', ${week.id}, true)`,
  );
  for (const { projectId, taskId, day, isBillable, minutesAfter } of cells) {
    await setCellTotal(transaction, week, { projectId, taskId, day, isBillable }, minutesAfter);
  }
  for (const day of new Set(cells.map((cell) => cell.day))) {
    await requireDayWithinLimit(transaction, week.userId, day);
  }
}

/** Finds out now whether the corrected days would be too long, without keeping the change. */
async function requireApplicable(transaction: Database, week: WeekRow, cells: ChangedCell[]) {
  const tried = new Error('Undo');
  await transaction
    .transaction(async (attempt) => {
      await applyCells(attempt, week, cells);
      throw tried;
    })
    .catch((error: unknown) => {
      if (error !== tried) throw error;
    });
}

export async function requestCorrection(
  context: ActorContext,
  { weekStart, reason, cells }: RequestCorrection,
) {
  await changeOwnTime(context, async (scope) => {
    const { transaction, announce, userId } = scope;
    const week = await lockWeek(transaction, userId, weekStart);
    if (week.status !== 'approved') {
      throw invalidCells('Only an approved week needs a correction.');
    }
    const isPending = and(
      eq(timesheetCorrections.timesheetId, week.id),
      eq(timesheetCorrections.status, 'pending'),
    );
    if ((await transaction.$count(timesheetCorrections, isPending)) > 0) {
      throw new DomainError('correction_pending', 'A correction of this week is already waiting.');
    }
    const approver = await findApprover(transaction, userId);
    if (!approver) throw new DomainError('no_approver', 'Nobody can approve your time yet.');

    const changed = await compareCells(context, scope, week, cells);
    await requireApplicable(transaction, week, changed);
    const [correction] = await transaction
      .insert(timesheetCorrections)
      .values({ timesheetId: week.id, reason, requestedAt: new Date() })
      .returning({ id: timesheetCorrections.id });
    if (!correction) throw new Error('The correction was not created.');
    await transaction
      .insert(correctedCells)
      .values(changed.map((cell) => ({ ...cell, correctionId: correction.id })));
    await recordAuditEvent(transaction, {
      action: 'timesheet.correction_requested',
      requestId: context.requestId,
      actorId: userId,
      targetUserId: userId,
      after: { weekStart, correctionId: correction.id },
    });
    announce({ audience: { userId: approver.id }, event: { type: 'approvals.changed' } });
  });
  return readOwnTimesheet(context, weekStart);
}

/** Holds the week first, like every other change to it, so two decisions cannot meet. */
async function lockCorrection(context: ActorContext, transaction: Database, correctionId: string) {
  const isCorrection = eq(timesheetCorrections.id, correctionId);
  const [found] = await transaction.select().from(timesheetCorrections).where(isCorrection);
  if (!found) {
    throw new DomainError('not_found', 'This correction does not exist, or you do not approve it.');
  }
  const [week] = await lockWeeksToDecide(context, transaction, [found.timesheetId]);
  const [correction] = await transaction.select().from(timesheetCorrections).where(isCorrection);
  if (!week || correction?.status !== 'pending') {
    throw new DomainError('stale_version', 'This correction has already been decided.');
  }
  return week;
}

/** The audit log keeps both values, also after a project or task gets a new name. */
const auditedCells = (cells: ChangedCell[], value: 'minutesBefore' | 'minutesAfter') =>
  cells.map((cell) => ({
    day: cell.day,
    projectId: cell.projectId,
    taskId: cell.taskId,
    isBillable: cell.isBillable,
    minutes: cell[value],
  }));

export function decideCorrection(
  context: ActorContext,
  correctionId: string,
  decision: DecideCorrection,
) {
  const { actor, requestId } = context;
  return commitAndPublish(context, async (transaction, announce) => {
    const week = await lockCorrection(context, transaction, correctionId);
    const status = decision.decision === 'approve' ? 'approved' : 'rejected';
    const cells = await transaction
      .select()
      .from(correctedCells)
      .where(eq(correctedCells.correctionId, correctionId));
    if (status === 'approved') await applyCells(transaction, week, cells);

    await transaction
      .update(timesheetCorrections)
      .set({
        ...{ status, decidedAt: new Date(), decidedBy: actor.userId },
        comment: decision.decision === 'reject' ? decision.comment : '',
      })
      .where(eq(timesheetCorrections.id, correctionId));
    await transaction
      .update(timesheets)
      .set({ version: sql`${timesheets.version} + 1` })
      .where(eq(timesheets.id, week.id));
    const { weekStart, userId } = week;
    await recordAuditEvent(transaction, {
      action: `timesheet.correction_${status}`,
      requestId,
      actorId: actor.userId,
      targetUserId: userId,
      before: { weekStart, correctionId, cells: auditedCells(cells, 'minutesBefore') },
      after: { weekStart, correctionId, cells: auditedCells(cells, 'minutesAfter') },
    });
    const actorId = actor.userId;
    await notifyAboutTime(transaction, announce, {
      ...{ kind: `correction_${status}`, userId, actorId, weekStart },
    });
    announce({ audience: { userId }, event: { type: 'time.changed' } });
    announce({ audience: { userId: actorId }, event: { type: 'approvals.changed' } });
  });
}
