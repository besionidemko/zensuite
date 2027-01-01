/** The one running timer of a person: starting, changing, stopping and discarding it. */
import { eq } from 'drizzle-orm';
import type {
  RunningTimer,
  StopTimer,
  StoppedTimer,
  TimerState,
  UpdateTimer,
  WorkTarget,
} from '@zensuite/contracts';
import { projects, runningTimers, tasks, timeEntries, type Database } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';
import { providedValues } from '../provided-values.ts';
import { openWork, taskProjects, toRecordedWork, workColumns } from './recorded-work.ts';
import { loadTimeSettings } from './schedules.ts';
import { splitByDay } from './split-by-day.ts';
import {
  changeOwnTime,
  markWeekChanged,
  openWeekForChange,
  requireDayWithinLimit,
  within,
  type OwnTimeScope,
} from './week-access.ts';

type NewTimer = WorkTarget & { note: string; isBillable?: boolean | undefined };

const noTimer = () => new DomainError('not_found', 'No timer is running.');

async function findTimer(database: Database, userId: string) {
  const [row] = await database
    .select({ timer: runningTimers, work: workColumns })
    .from(runningTimers)
    .innerJoin(projects, eq(projects.id, runningTimers.projectId))
    .leftJoin(tasks, eq(tasks.id, runningTimers.taskId))
    .leftJoin(taskProjects, eq(taskProjects.id, tasks.projectId))
    .where(eq(runningTimers.userId, userId));
  return row && { timer: row.timer, work: toRecordedWork(row.work) };
}
type FoundTimer = NonNullable<Awaited<ReturnType<typeof findTimer>>>;

export async function getTimer(
  { database, actor }: ActorContext,
  stopped: StoppedTimer | null = null,
): Promise<TimerState> {
  const [found, settings] = await Promise.all([
    findTimer(database, actor.userId),
    loadTimeSettings(database),
  ]);
  const timer: RunningTimer | null = found
    ? {
        ...found.work,
        startedAt: found.timer.startedAt.toISOString(),
        note: found.timer.note,
        isBillable: found.timer.isBillable,
      }
    : null;
  return { timer, stopped, isBillableByDefault: settings.isBillableByDefault };
}

/** Turns the timer into one entry for each day it ran on. */
async function recordTimer(
  scope: OwnTimeScope,
  { timer, work }: FoundTimer,
  endedAt: Date,
): Promise<StoppedTimer> {
  const { transaction, userId, timeZone } = scope;
  const { projectId, taskId, isBillable, note } = timer;
  const parts = splitByDay(timer.startedAt, endedAt, timeZone);
  for (const part of parts) {
    const week = await openWeekForChange(scope, part.day);
    await transaction
      .insert(timeEntries)
      .values({ ...part, projectId, taskId, isBillable, note, timesheetId: week.id, userId });
    await requireDayWithinLimit(transaction, userId, part.day);
    await markWeekChanged(transaction, week);
  }
  await transaction.delete(runningTimers).where(eq(runningTimers.userId, userId));
  return { ...work, minutes: parts.reduce((sum, { minutes }) => sum + minutes, 0) };
}

/** Stops the timer that is running, if any, and says so in the answer. */
export async function startTimer(context: ActorContext, start: NewTimer) {
  const { projectKey, taskKey, note, isBillable } = start;
  const stopped = await changeOwnTime(context, async (scope) => {
    const { transaction, userId, settings, now, today } = scope;
    const work = await openWork(within(context, transaction), { projectKey, taskKey });
    const running = await findTimer(transaction, userId);
    const previous = running ? await recordTimer(scope, running, now) : null;
    // Better to hear now that the week is locked than after hours of work.
    await openWeekForChange(scope, today);
    await transaction.insert(runningTimers).values({
      ...work,
      userId,
      note,
      isBillable: isBillable ?? settings.isBillableByDefault,
      startedAt: now,
    });
    return previous;
  });
  return getTimer(context, stopped);
}

export async function updateTimer(context: ActorContext, changes: UpdateTimer) {
  await changeOwnTime(context, async ({ transaction, userId }) => {
    if (!(await findTimer(transaction, userId))) throw noTimer();
    const values = providedValues(changes);
    if (Object.keys(values).length === 0) return;
    await transaction.update(runningTimers).set(values).where(eq(runningTimers.userId, userId));
  });
  return getTimer(context);
}

export async function stopTimer(context: ActorContext, { endedAt }: StopTimer) {
  const stopped = await changeOwnTime(context, async (scope) => {
    const running = await findTimer(scope.transaction, scope.userId);
    if (!running) throw noTimer();
    const end = endedAt ? new Date(endedAt) : scope.now;
    if (end > scope.now || end < running.timer.startedAt) {
      throw new DomainError(
        'invalid_request',
        'The end must be after the start, and not later than now.',
      );
    }
    return recordTimer(scope, running, end);
  });
  return getTimer(context, stopped);
}

export async function discardTimer(context: ActorContext) {
  await changeOwnTime(context, async ({ transaction, userId }) => {
    await transaction.delete(runningTimers).where(eq(runningTimers.userId, userId));
  });
  return getTimer(context);
}
