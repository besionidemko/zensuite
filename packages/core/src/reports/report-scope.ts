/** Limits reports to the time someone may see, and to the filters they chose. */
import { and, between, eq, inArray, or, type SQL } from 'drizzle-orm';
import type { ReportQuery } from '@zensuite/contracts';
import { clients, projectMembers, projects, timeEntries } from '@zensuite/db';
import { isPermitted } from '../access/is-permitted.ts';
import type { ActorContext } from '../context.ts';
import { findPeopleApprovedBy } from '../time/approvers.ts';

/** People whose every hour the actor may see. Nothing means everyone. */
export async function findVisiblePeople({ database, actor }: ActorContext) {
  if (isPermitted(actor, 'view_time_reports')) return undefined;
  const isApprover = isPermitted(actor, 'view_time_reports', { approverId: actor.userId });
  const reports = isApprover ? await findPeopleApprovedBy(database, actor.userId) : [];
  return [actor.userId, ...reports];
}

/** For queries on time entries. Leading a project shows the time others recorded on it. */
async function visibleTime(context: ActorContext): Promise<SQL | undefined> {
  const { database, actor } = context;
  const people = await findVisiblePeople(context);
  if (!people) return undefined;
  const ledProjects = database
    .select({ id: projectMembers.projectId })
    .from(projectMembers)
    .where(and(eq(projectMembers.userId, actor.userId), eq(projectMembers.role, 'lead')));
  const seesLedProjects = isPermitted(actor, 'view_time_reports', { projectLeadId: actor.userId });
  return or(
    inArray(timeEntries.userId, people),
    seesLedProjects ? inArray(timeEntries.projectId, ledProjects) : undefined,
  );
}

/** Without the period, for the report that also needs what came before it. */
export async function chosenTime(context: ActorContext, query: ReportQuery) {
  const { database } = context;
  const { personId, projectKey, client } = query;
  const projectsOfClient = database
    .select({ id: projects.id })
    .from(projects)
    .innerJoin(clients, eq(clients.id, projects.clientId))
    .where(eq(clients.name, client ?? ''));
  const projectWithKey = database
    .select({ id: projects.id })
    .from(projects)
    .where(eq(projects.key, projectKey ?? ''));
  return and(
    await visibleTime(context),
    personId ? eq(timeEntries.userId, personId) : undefined,
    projectKey ? inArray(timeEntries.projectId, projectWithKey) : undefined,
    client ? inArray(timeEntries.projectId, projectsOfClient) : undefined,
  );
}

export const inPeriod = ({ from, to }: ReportQuery) => between(timeEntries.day, from, to);
