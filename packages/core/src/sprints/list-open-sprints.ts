/** The planned and running sprints of a project, with what fits into each per person. */
import { and, asc, eq, inArray, isNull, ne, sql } from 'drizzle-orm';
import type { OpenSprint, PersonCapacity, WorkAmount } from '@zensuite/contracts';
import {
  projectMembers,
  sprintCommitments,
  sprints,
  tasks,
  users,
  workflowStatuses,
  type Database,
} from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { openProject } from '../projects/project-access.ts';
import { availableMinutesOf } from '../time/hours-balance.ts';
import { loadSchedules, type Schedules } from '../time/schedules.ts';
import type { SprintRow } from './sprint-access.ts';
import { isDone, isInScope, noWork, sumOfWork, taskWorkColumns } from './work-amounts.ts';

type OpenSprintRow = SprintRow & { status: OpenSprint['status'] };

const isOpen = (sprint: SprintRow): sprint is OpenSprintRow => sprint.status !== 'completed';

/** One row per sprint and assignee, so every total comes from the same moment. */
const loadWorkPerPerson = (database: Database, sprintIds: string[]) =>
  database
    .select({
      sprintId: tasks.sprintId,
      assigneeId: tasks.assigneeId,
      fullName: users.fullName,
      scope: taskWorkColumns(isInScope),
      done: taskWorkColumns(isDone),
      unestimatedTasks: sql<number>`(
        count(*) FILTER (WHERE ${isInScope} AND ${tasks.estimateMinutes} IS NULL)
      )::int`,
      addedTasks: sql<number>`(
        count(*) FILTER (WHERE ${isInScope} AND ${sprintCommitments.taskId} IS NULL)
      )::int`,
    })
    .from(tasks)
    .innerJoin(workflowStatuses, eq(workflowStatuses.id, tasks.statusId))
    .leftJoin(users, eq(users.id, tasks.assigneeId))
    .leftJoin(
      sprintCommitments,
      and(eq(sprintCommitments.sprintId, tasks.sprintId), eq(sprintCommitments.taskId, tasks.id)),
    )
    .where(and(inArray(tasks.sprintId, sprintIds), isNull(tasks.deletedAt)))
    .groupBy(tasks.sprintId, tasks.assigneeId, users.fullName);
type PersonWork = Awaited<ReturnType<typeof loadWorkPerPerson>>[number];

/** Viewers read along and do no work in the project. */
const loadTeam = (database: Database, projectId: string) =>
  database
    .select({ id: users.id, fullName: users.fullName })
    .from(projectMembers)
    .innerJoin(users, eq(users.id, projectMembers.userId))
    .where(
      and(
        eq(projectMembers.projectId, projectId),
        ne(projectMembers.role, 'viewer'),
        eq(users.status, 'active'),
      ),
    )
    .orderBy(sql`${users.fullName} COLLATE "und-x-icu"`);
type Team = Awaited<ReturnType<typeof loadTeam>>;

const total = (amounts: readonly WorkAmount[]): WorkAmount =>
  amounts.reduce(
    (sum, amount) => ({
      points: sum.points + amount.points,
      minutes: sum.minutes + amount.minutes,
      tasks: sum.tasks + amount.tasks,
    }),
    noWork,
  );

type CapacityFacts = { team: Team; schedules: Schedules; work: readonly PersonWork[] };

/** Working hours without public holidays. Leave will shorten them once those records exist. */
function capacityOf(sprint: SprintRow, { team, schedules, work }: CapacityFacts): PersonCapacity[] {
  const period = { first: sprint.startDate, last: sprint.endDate };
  const entryFor = (person: { id: string; fullName: string }, availableMinutes: number) => {
    const own = work.find(({ assigneeId }) => assigneeId === person.id);
    return {
      person: { id: person.id, fullName: person.fullName },
      availableMinutes,
      planned: own?.scope ?? noWork,
      unestimatedTasks: own?.unestimatedTasks ?? 0,
    };
  };
  const teamIds = new Set(team.map(({ id }) => id));
  // Someone who left the team may still hold tasks, which then need a new assignee.
  const formerMembers = work.flatMap(({ assigneeId, fullName, scope }) =>
    assigneeId && fullName !== null && !teamIds.has(assigneeId) && scope.tasks > 0
      ? [{ id: assigneeId, fullName }]
      : [],
  );
  return [
    ...team.map((person) =>
      entryFor(person, availableMinutesOf(schedules.daysOf(person.id, period))),
    ),
    ...formerMembers.map((person) => entryFor(person, 0)),
  ];
}

export async function listOpenSprints(
  context: ActorContext,
  projectKey: string,
): Promise<OpenSprint[]> {
  const { database } = context;
  const { project } = await openProject(context, projectKey);
  const rows = await database
    .select()
    .from(sprints)
    .where(and(eq(sprints.projectId, project.id), ne(sprints.status, 'completed')))
    .orderBy(sql`${sprints.status} = 'active' DESC`, asc(sprints.startDate), asc(sprints.id));
  if (rows.length === 0) return [];

  const sprintIds = rows.map(({ id }) => id);
  const [team, work, commitments] = await Promise.all([
    loadTeam(database, project.id),
    loadWorkPerPerson(database, sprintIds),
    database.select().from(sprintCommitments).where(inArray(sprintCommitments.sprintId, sprintIds)),
  ]);

  const schedules = await loadSchedules(
    database,
    team.map(({ id }) => id),
    {
      first: rows.map(({ startDate }) => startDate).reduce((one, two) => (one < two ? one : two)),
      last: rows.map(({ endDate }) => endDate).reduce((one, two) => (one > two ? one : two)),
    },
  );

  return rows.filter(isOpen).map((sprint) => {
    const { id, name, goal, status, startDate, endDate, version } = sprint;
    const own = work.filter(({ sprintId }) => sprintId === id);
    const isActive = status === 'active';
    return {
      ...{ id, name, goal, status, startDate, endDate, version },
      scope: total(own.map(({ scope }) => scope)),
      done: total(own.map(({ done }) => done)),
      committed: isActive ? sumOfWork(commitments.filter(({ sprintId }) => sprintId === id)) : null,
      addedTasks: isActive ? own.reduce((sum, { addedTasks }) => sum + addedTasks, 0) : 0,
      capacity: capacityOf(sprint, { team, schedules, work: own }),
      unassigned: own.find(({ assigneeId }) => assigneeId === null)?.scope ?? noWork,
    };
  });
}
