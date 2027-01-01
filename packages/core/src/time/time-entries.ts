/** Recording time by hand: single entries, and the cells of the weekly grid. */
import { and, eq } from 'drizzle-orm';
import type { SetCell, UpdateTimeEntry, WorkTarget } from '@zensuite/contracts';
import { timeEntries } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';
import { providedValues } from '../provided-values.ts';
import { hasRow, setCellTotal } from './cells.ts';
import { readOwnTimesheet } from './read-timesheet.ts';
import { findWork, openWork, type WorkIds } from './recorded-work.ts';
import {
  changeOwnTime,
  markWeekChanged,
  openWeekForChange,
  requireDayWithinLimit,
  within,
  type OwnTimeScope,
  type WeekRow,
} from './week-access.ts';

type NewEntry = WorkTarget & {
  day: string;
  minutes: number;
  note: string;
  isBillable?: boolean | undefined;
};

export async function createTimeEntry(context: ActorContext, entry: NewEntry) {
  const { projectKey, taskKey, isBillable, ...values } = entry;
  await changeOwnTime(context, async (scope) => {
    const { transaction, userId, settings } = scope;
    const work = await openWork(within(context, transaction), { projectKey, taskKey });
    const week = await openWeekForChange(scope, entry.day);
    await transaction.insert(timeEntries).values({
      ...values,
      ...work,
      isBillable: isBillable ?? settings.isBillableByDefault,
      timesheetId: week.id,
      userId,
    });
    await requireDayWithinLimit(transaction, userId, entry.day);
    await markWeekChanged(transaction, week);
  });
  return readOwnTimesheet(context, entry.day);
}

async function findOwnEntry({ transaction, userId }: OwnTimeScope, entryId: string) {
  const [entry] = await transaction
    .select()
    .from(timeEntries)
    .where(and(eq(timeEntries.id, entryId), eq(timeEntries.userId, userId)));
  if (!entry) {
    throw new DomainError('not_found', 'This time entry does not exist, or it is not yours.');
  }
  return entry;
}

export async function updateTimeEntry(
  context: ActorContext,
  entryId: string,
  { work, ...changes }: UpdateTimeEntry,
) {
  const day = await changeOwnTime(context, async (scope) => {
    const { transaction, userId } = scope;
    const entry = await findOwnEntry(scope, entryId);
    const newDay = changes.day ?? entry.day;
    const oldWeek = await openWeekForChange(scope, entry.day);
    const week = await openWeekForChange(scope, newDay);
    await transaction
      .update(timeEntries)
      .set({
        ...providedValues(changes),
        ...(work && (await openWork(within(context, transaction), work))),
        timesheetId: week.id,
        // On another day the moments of the timer would no longer be true.
        ...(newDay !== entry.day && { startedAt: null, endedAt: null }),
      })
      .where(eq(timeEntries.id, entry.id));
    await requireDayWithinLimit(transaction, userId, newDay);
    await markWeekChanged(transaction, oldWeek);
    if (week.id !== oldWeek.id) await markWeekChanged(transaction, week);
    return entry.day;
  });
  return readOwnTimesheet(context, day);
}

export async function deleteTimeEntry(context: ActorContext, entryId: string) {
  const day = await changeOwnTime(context, async (scope) => {
    const entry = await findOwnEntry(scope, entryId);
    const week = await openWeekForChange(scope, entry.day);
    await scope.transaction.delete(timeEntries).where(eq(timeEntries.id, entry.id));
    await markWeekChanged(scope.transaction, week);
    return entry.day;
  });
  return readOwnTimesheet(context, day);
}

/** A row that exists may still change after its owner lost access to the project. */
export async function openRow(
  context: ActorContext,
  week: WeekRow,
  target: WorkTarget,
): Promise<WorkIds> {
  const known = await findWork(context.database, target);
  if (known && (await hasRow(context.database, week, known))) return known;
  return openWork(context, target);
}

export async function setCell(context: ActorContext, cell: SetCell) {
  const { projectKey, taskKey, day, isBillable, minutes } = cell;
  await changeOwnTime(context, async (scope) => {
    const { transaction, userId } = scope;
    const week = await openWeekForChange(scope, day);
    const work = await openRow(within(context, transaction), week, { projectKey, taskKey });
    await setCellTotal(transaction, week, { ...work, day, isBillable }, minutes);
    await requireDayWithinLimit(transaction, userId, day);
    await markWeekChanged(transaction, week);
  });
  return readOwnTimesheet(context, day);
}
