/** The total of one row on one day of a week, and what changes when it is set. */
import { and, asc, eq, inArray, isNull } from 'drizzle-orm';
import { timeEntries, type Database } from '@zensuite/db';
import { fitEntries } from './fit-entries.ts';
import type { WorkIds } from './recorded-work.ts';
import type { WeekRow } from './week-access.ts';

export type Cell = WorkIds & { day: string; isBillable: boolean };

export const findCellEntries = (database: Database, { id }: WeekRow, cell: Cell) =>
  database
    .select({ id: timeEntries.id, minutes: timeEntries.minutes })
    .from(timeEntries)
    .where(
      and(
        eq(timeEntries.timesheetId, id),
        eq(timeEntries.day, cell.day),
        eq(timeEntries.projectId, cell.projectId),
        cell.taskId === null ? isNull(timeEntries.taskId) : eq(timeEntries.taskId, cell.taskId),
        eq(timeEntries.isBillable, cell.isBillable),
      ),
    )
    .orderBy(asc(timeEntries.id));

/** Whether the week has the row of this cell, on any day. */
export async function hasRow(database: Database, { id }: WeekRow, { projectId, taskId }: WorkIds) {
  const isInRow = and(
    eq(timeEntries.timesheetId, id),
    eq(timeEntries.projectId, projectId),
    taskId === null ? isNull(timeEntries.taskId) : eq(timeEntries.taskId, taskId),
  );
  return (await database.$count(timeEntries, isInRow)) > 0;
}

export async function setCellTotal(
  transaction: Database,
  week: WeekRow,
  cell: Cell,
  minutes: number,
) {
  const entries = await findCellEntries(transaction, week, cell);
  const { changed, removedIds, added } = fitEntries(entries, minutes);
  if (removedIds.length > 0) {
    await transaction.delete(timeEntries).where(inArray(timeEntries.id, removedIds));
  }
  for (const entry of changed) {
    await transaction
      .update(timeEntries)
      .set({ minutes: entry.minutes })
      .where(eq(timeEntries.id, entry.id));
  }
  if (added > 0) {
    await transaction
      .insert(timeEntries)
      .values({ ...cell, timesheetId: week.id, userId: week.userId, minutes: added });
  }
}
