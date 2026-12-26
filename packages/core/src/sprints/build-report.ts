/** Puts together the report of a sprint that is about to close. */
import { and, asc, eq, isNull, sql } from 'drizzle-orm';
import {
  companyDayOf,
  type ReportedTask,
  type SprintOutcome,
  type SprintReport,
  type StatusCategory,
} from '@zensuite/contracts';
import { projects, tasks, users, workflowStatuses, type Database } from '@zensuite/db';
import { taskKeyColumn } from '../tasks/task-key.ts';
import type { SprintRow } from './sprint-access.ts';
import { loadSprintDays } from './sprint-snapshots.ts';
import { loadCommitments, sumOfWork } from './work-amounts.ts';

function outcomeOf(category: StatusCategory): SprintOutcome {
  if (category === 'done') return 'completed';
  return category === 'cancelled' ? 'cancelled' : 'unfinished';
}

const loadSprintTasks = (database: Database, sprintId: string) =>
  database
    .select({
      id: tasks.id,
      key: taskKeyColumn,
      title: tasks.title,
      points: tasks.points,
      estimateMinutes: tasks.estimateMinutes,
      assignee: users.fullName,
      category: workflowStatuses.category,
    })
    .from(tasks)
    .innerJoin(projects, eq(projects.id, tasks.projectId))
    .innerJoin(workflowStatuses, eq(workflowStatuses.id, tasks.statusId))
    .leftJoin(users, eq(users.id, tasks.assigneeId))
    .where(and(eq(tasks.sprintId, sprintId), isNull(tasks.deletedAt)))
    .orderBy(asc(sql`${tasks.rank}`));

export async function buildSprintReport(
  database: Database,
  sprint: SprintRow,
  movedTo: string | null,
): Promise<SprintReport> {
  const commitments = await loadCommitments(database, sprint.id);
  const current = await loadSprintTasks(database, sprint.id);
  const days = await loadSprintDays(database, sprint.id);
  const committedIds = new Set(commitments.map(({ taskId }) => taskId));
  const currentIds = new Set(current.map(({ id }) => id));

  const reported: ReportedTask[] = current.map(({ id, category, ...task }) => ({
    ...task,
    outcome: outcomeOf(category),
    wasAdded: !committedIds.has(id),
  }));
  const removed: ReportedTask[] = commitments
    .filter(({ taskId }) => !currentIds.has(taskId))
    .map(({ taskKey, title, points, estimateMinutes }) => ({
      ...{ key: taskKey, title, points, estimateMinutes },
      assignee: null,
      outcome: 'removed',
      wasAdded: false,
    }));
  const having = (outcome: SprintOutcome) => reported.filter((task) => task.outcome === outcome);

  const { id, name, goal, startDate, endDate } = sprint;
  return {
    ...{ id, name, goal, startDate, endDate, days, movedTo },
    completedOn: companyDayOf(new Date()),
    committed: sumOfWork(commitments),
    added: sumOfWork(
      reported.filter(({ wasAdded, outcome }) => wasAdded && outcome !== 'cancelled'),
    ),
    removed: sumOfWork([...removed, ...having('cancelled').filter(({ wasAdded }) => !wasAdded)]),
    completed: sumOfWork(having('completed')),
    unfinished: sumOfWork(having('unfinished')),
    tasks: [...reported, ...removed],
  };
}
