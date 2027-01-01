/** Corrections of locked weeks, each with the original and corrected value of every cell. */
import { asc, desc, eq, inArray, type SQL } from 'drizzle-orm';
import type { WaitingCorrection } from '@zensuite/contracts';
import {
  correctedCells,
  projects,
  tasks,
  timesheetCorrections,
  timesheets,
  users,
  type Database,
} from '@zensuite/db';
import { alias } from 'drizzle-orm/pg-core';
import { taskProjects, toRecordedWork, workColumns } from './recorded-work.ts';

const deciders = alias(users, 'deciders');

async function loadCells(database: Database, correctionIds: string[]) {
  const rows = await database
    .select({
      ...workColumns,
      correctionId: correctedCells.correctionId,
      day: correctedCells.day,
      isBillable: correctedCells.isBillable,
      minutesBefore: correctedCells.minutesBefore,
      minutesAfter: correctedCells.minutesAfter,
    })
    .from(correctedCells)
    .innerJoin(projects, eq(projects.id, correctedCells.projectId))
    .leftJoin(tasks, eq(tasks.id, correctedCells.taskId))
    .leftJoin(taskProjects, eq(taskProjects.id, tasks.projectId))
    .where(inArray(correctedCells.correctionId, correctionIds))
    .orderBy(asc(correctedCells.day), asc(correctedCells.id));
  return rows.map(({ correctionId, day, isBillable, minutesBefore, minutesAfter, ...work }) => ({
    correctionId,
    cell: { ...toRecordedWork(work), day, isBillable, minutesBefore, minutesAfter },
  }));
}

/** The condition may use the correction and its timesheet. The newest correction comes first. */
export async function loadCorrections(
  database: Database,
  condition: SQL | undefined,
): Promise<WaitingCorrection[]> {
  const rows = await database
    .select({
      correction: timesheetCorrections,
      weekStart: timesheets.weekStart,
      person: { id: users.id, fullName: users.fullName },
      decidedBy: { id: deciders.id, fullName: deciders.fullName },
    })
    .from(timesheetCorrections)
    .innerJoin(timesheets, eq(timesheets.id, timesheetCorrections.timesheetId))
    .innerJoin(users, eq(users.id, timesheets.userId))
    .leftJoin(deciders, eq(deciders.id, timesheetCorrections.decidedBy))
    .where(condition)
    .orderBy(desc(timesheetCorrections.id));
  const cells = await loadCells(
    database,
    rows.map(({ correction }) => correction.id),
  );
  return rows.map(({ correction, weekStart, person, decidedBy }) => ({
    id: correction.id,
    status: correction.status,
    reason: correction.reason,
    requestedAt: correction.requestedAt.toISOString(),
    decidedAt: correction.decidedAt?.toISOString() ?? null,
    decidedBy,
    comment: correction.comment,
    cells: cells.flatMap(({ correctionId, cell }) =>
      correctionId === correction.id ? [cell] : [],
    ),
    person,
    weekStart,
  }));
}
