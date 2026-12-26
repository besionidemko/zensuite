/** Gives a sample project sprints with a past: commitments, daily snapshots and reports. */
import { eq } from 'drizzle-orm';
import {
  daysFrom,
  type ReportedTask,
  type SprintReport,
  type WorkAmount,
} from '@zensuite/contracts';
import type { Database } from '../client.ts';
import {
  sprintCommitments,
  sprintDailySnapshots,
  sprintReports,
  sprints,
  tasks,
  users,
} from '../schema/index.ts';
import { dayInDays } from './sample-days.ts';
import type { SampleProject, SampleSprint, SampleTask } from './sample-projects/sample-types.ts';

type SprintWithId = { id: string; sample: SampleSprint };
type SprintTask = Omit<ReportedTask, 'outcome' | 'wasAdded'> & {
  id: string;
  joinedOn: string;
  finishedOn: string | null;
};

const withChildren = (list: readonly SampleTask[]): SampleTask[] =>
  list.flatMap((task) => [task, ...withChildren(task.children ?? [])]);

function statusOf({ startsIn, endsIn }: SampleSprint) {
  if (startsIn > 0) return 'planned';
  return endsIn < 0 ? 'completed' : 'active';
}

export async function addSprints(
  database: Database,
  projectId: string,
  sample: SampleProject,
): Promise<SprintWithId[]> {
  const added: SprintWithId[] = [];
  for (const sprint of sample.sprints ?? []) {
    const { name, goal, startsIn, endsIn } = sprint;
    const [row] = await database
      .insert(sprints)
      .values({
        ...{ projectId, name, goal, status: statusOf(sprint) },
        startDate: dayInDays(startsIn),
        endDate: dayInDays(endsIn),
      })
      .returning({ id: sprints.id });
    if (!row) throw new Error(`The sample sprint “${name}” was not added.`);
    added.push({ id: row.id, sample: sprint });
  }
  return added;
}

const sumOf = (list: readonly SprintTask[]): WorkAmount => ({
  points: list.reduce((sum, { points }) => sum + (points ?? 0), 0),
  minutes: list.reduce((sum, { estimateMinutes }) => sum + (estimateMinutes ?? 0), 0),
  tasks: list.length,
});

/** The tasks a sprint held, including those that moved on when it closed. */
async function loadTasksOf(
  database: Database,
  { projectId, projectKey }: { projectId: string; projectKey: string },
  sample: SampleProject,
  sprint: SampleSprint,
): Promise<SprintTask[]> {
  const rows = await database
    .select({ task: tasks, assignee: users.fullName })
    .from(tasks)
    .leftJoin(users, eq(users.id, tasks.assigneeId))
    .where(eq(tasks.projectId, projectId));
  const samples = new Map(withChildren(sample.tasks).map((task) => [task.title, task]));

  return rows.flatMap(({ task, assignee }) => {
    const { sprint: finalSprint, joinedIn } = samples.get(task.title) ?? {};
    const isCarriedOver = sprint.carriedOver.includes(task.title);
    if (finalSprint !== sprint.name && !isCarriedOver) return [];
    const { id, title, points, estimateMinutes, finishedAt } = task;
    return [
      {
        ...{ id, title, points, estimateMinutes, assignee },
        key: `${projectKey}-${String(task.number)}`,
        joinedOn: dayInDays(isCarriedOver ? sprint.startsIn : (joinedIn ?? sprint.startsIn)),
        finishedOn: isCarriedOver ? null : (finishedAt?.toISOString().slice(0, 10) ?? null),
      },
    ];
  });
}

function historyOf(sprint: SampleSprint, list: readonly SprintTask[]) {
  return daysFrom(dayInDays(sprint.startsIn), dayInDays(Math.min(sprint.endsIn, 0))).map((day) => ({
    day,
    scope: sumOf(list.filter(({ joinedOn }) => joinedOn <= day)),
    done: sumOf(list.filter(({ finishedOn }) => finishedOn !== null && finishedOn <= day)),
  }));
}

function reportOf(
  { id, sample }: SprintWithId,
  list: readonly SprintTask[],
  movedTo: string | null,
) {
  const startDate = dayInDays(sample.startsIn);
  const endDate = dayInDays(sample.endsIn);
  const isAdded = ({ joinedOn }: SprintTask) => joinedOn > startDate;
  const isFinished = ({ finishedOn }: SprintTask) => finishedOn !== null;
  const report: SprintReport = {
    ...{ id, name: sample.name, goal: sample.goal, startDate, endDate, movedTo },
    completedOn: endDate,
    days: historyOf(sample, list),
    committed: sumOf(list.filter((task) => !isAdded(task))),
    added: sumOf(list.filter(isAdded)),
    removed: sumOf([]),
    completed: sumOf(list.filter(isFinished)),
    unfinished: sumOf(list.filter((task) => !isFinished(task))),
    tasks: list.map((task) => ({
      key: task.key,
      title: task.title,
      points: task.points,
      estimateMinutes: task.estimateMinutes,
      assignee: task.assignee,
      outcome: isFinished(task) ? 'completed' : 'unfinished',
      wasAdded: isAdded(task),
    })),
  };
  return report;
}

/** Call it once the tasks exist. Sprints that have not started have no past. */
export async function addSprintHistory(
  database: Database,
  project: { projectId: string; projectKey: string },
  sample: SampleProject,
  added: readonly SprintWithId[],
) {
  for (const [index, sprint] of added.entries()) {
    const status = statusOf(sprint.sample);
    if (status === 'planned') continue;
    const sprintId = sprint.id;
    const list = await loadTasksOf(database, project, sample, sprint.sample);
    const committed = list.filter(({ joinedOn }) => joinedOn === dayInDays(sprint.sample.startsIn));
    await database.insert(sprintCommitments).values(
      committed.map(({ id, key, title, points, estimateMinutes }) => ({
        ...{ sprintId, taskId: id, taskKey: key, title, points, estimateMinutes },
      })),
    );
    await database.insert(sprintDailySnapshots).values(
      historyOf(sprint.sample, list).map(({ day, scope, done }) => ({
        ...{ sprintId, day },
        ...{ scopePoints: scope.points, scopeMinutes: scope.minutes, scopeTasks: scope.tasks },
        ...{ donePoints: done.points, doneMinutes: done.minutes, doneTasks: done.tasks },
      })),
    );
    if (status !== 'completed') continue;
    const report = reportOf(sprint, list, added[index + 1]?.sample.name ?? null);
    await database.insert(sprintReports).values({ sprintId, report });
  }
}
