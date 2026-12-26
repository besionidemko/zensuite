/** Writes one sample project with everything in it to the database. */
import { eq, sql } from 'drizzle-orm';
import { generateNKeysBetween } from 'fractional-indexing';
import { finishedCategories, type StatusCategory } from '@zensuite/contracts';
import type { Database } from '../client.ts';
import { defaultWorkflow } from '../default-workflow.ts';
import {
  checklistItems,
  clients,
  comments,
  components,
  labels,
  milestones,
  projectMembers,
  projects,
  taskActivity,
  taskKeys,
  taskLabels,
  tasks,
  taskWatchers,
  workflowStatuses,
} from '../schema/index.ts';
import { addSprintHistory, addSprints } from './add-sample-sprints.ts';
import { dayInDays, momentInDays } from './sample-days.ts';
import { findIdByEmail, sampleEmail } from './sample-people.ts';
import type { SampleProject, SampleTask } from './sample-projects/sample-types.ts';

const dateInDays = (days: number | undefined) => (days === undefined ? null : dayInDays(days));

const paragraph = (text: string) => `<p>${text}</p>`;
const withoutTags = (html: string) => html.replaceAll(/<[^>]+>/g, ' ').trim();

type Named = { id: string; name: string };

/** Fails loudly, because a wrong name can only be a mistake in the sample data. */
function idByName(rows: readonly Named[], name: string) {
  const row = rows.find((candidate) => candidate.name === name);
  if (!row) throw new Error(`The sample data mentions “${name}”, which does not exist.`);
  return row.id;
}
const optionalId = (rows: readonly Named[], name: string | undefined) =>
  name === undefined ? null : idByName(rows, name);

async function personId(database: Database, fullName: string) {
  const id = await findIdByEmail(database, sampleEmail(fullName));
  if (!id) throw new Error(`The sample person ${fullName} does not exist.`);
  return id;
}

async function addProject(database: Database, sample: SampleProject) {
  let clientId: string | null = null;
  if (sample.client) {
    const [client] = await database
      .insert(clients)
      .values({ name: sample.client })
      .onConflictDoUpdate({ target: clients.name, set: { name: sample.client } })
      .returning();
    clientId = client?.id ?? null;
  }
  const { key, name, description, color } = sample;
  const [project] = await database
    .insert(projects)
    .values({ key, name, description, color, clientId })
    .onConflictDoNothing({ target: projects.key })
    .returning();
  return project;
}

async function addMembers(database: Database, projectId: string, sample: SampleProject) {
  const members = [
    { role: 'lead' as const, names: [sample.lead] },
    { role: 'contributor' as const, names: sample.contributors },
    { role: 'viewer' as const, names: sample.viewers },
  ];
  for (const { role, names } of members) {
    for (const fullName of names) {
      const userId = await personId(database, fullName);
      await database.insert(projectMembers).values({ projectId, userId, role });
    }
  }
}

async function addLists(database: Database, projectId: string, sample: SampleProject) {
  const statuses = await database
    .insert(workflowStatuses)
    .values(
      defaultWorkflow.map((status, position) => ({
        ...status,
        position,
        projectId,
        wipLimit: status.category === 'in_progress' ? 4 : null,
      })),
    )
    .returning();
  const labelRows = await database
    .insert(labels)
    .values(sample.labels.map((label) => ({ ...label, projectId })))
    .returning();
  const componentRows =
    sample.components.length === 0
      ? []
      : await database
          .insert(components)
          .values(sample.components.map((name) => ({ name, projectId })))
          .returning();
  const milestoneRows =
    sample.milestones.length === 0
      ? []
      : await database
          .insert(milestones)
          .values(
            sample.milestones.map(({ name, dueIn }) => ({
              name,
              projectId,
              dueDate: dateInDays(dueIn),
            })),
          )
          .returning();
  const added = await addSprints(database, projectId, sample);
  const sprintRows = added.map(({ id, sample: { name } }) => ({ id, name }));
  return { statuses, labelRows, componentRows, milestoneRows, sprintRows, added };
}
type Lists = Awaited<ReturnType<typeof addLists>>;

function statusIdOf({ statuses }: Lists, category: StatusCategory) {
  const status = statuses.find((candidate) => candidate.category === category);
  if (!status) throw new Error(`The default workflow has no ${category} status.`);
  return status.id;
}

type NewTask = {
  projectId: string;
  projectKey: string;
  number: number;
  rank: string;
  parentId: string | null;
  reporterId: string;
  lists: Lists;
};

type AddedTask = { taskId: string; assigneeId: string | null } & Pick<
  NewTask,
  'reporterId' | 'lists'
>;

async function addTaskDetails(database: Database, sample: SampleTask, added: AddedTask) {
  const { taskId, reporterId, assigneeId, lists } = added;
  await database.insert(taskActivity).values({
    taskId,
    actorId: reporterId,
    field: 'created',
  });
  for (const userId of new Set([reporterId, ...(assigneeId ? [assigneeId] : [])])) {
    await database.insert(taskWatchers).values({ taskId, userId });
  }
  if (sample.label) {
    const labelId = idByName(lists.labelRows, sample.label);
    await database.insert(taskLabels).values({ taskId, labelId });
  }
  for (const [position, text] of (sample.checklist ?? []).entries()) {
    const isDone = position === 0;
    await database.insert(checklistItems).values({ taskId, text, position, isDone });
  }
  for (const { author, text } of sample.comments ?? []) {
    await database.insert(comments).values({
      taskId,
      authorId: await personId(database, author),
      body: paragraph(text),
      bodyText: text,
    });
  }
}

async function addTask(database: Database, sample: SampleTask, context: NewTask) {
  const { projectId, projectKey, number, rank, parentId, reporterId, lists } = context;
  const { title, description = '', dueIn, startsIn, status, estimateHours } = sample;
  const assigneeId = sample.assignee ? await personId(database, sample.assignee) : null;
  const [task] = await database
    .insert(tasks)
    .values({
      ...{ projectId, number, rank, parentId, reporterId, assigneeId, title, description },
      type: sample.type ?? 'task',
      descriptionText: withoutTags(description),
      statusId: statusIdOf(lists, status),
      priority: sample.priority ?? 'medium',
      componentId: optionalId(lists.componentRows, sample.component),
      milestoneId: optionalId(lists.milestoneRows, sample.milestone),
      sprintId: optionalId(lists.sprintRows, sample.sprint),
      points: sample.points ?? null,
      estimateMinutes: estimateHours === undefined ? null : estimateHours * 60,
      startDate: dateInDays(startsIn),
      dueDate: dateInDays(dueIn),
      finishedAt: finishedCategories.includes(status)
        ? momentInDays(Math.min(dueIn ?? -1, -1))
        : null,
    })
    .returning();
  if (!task) throw new Error(`The sample task “${title}” was not added.`);

  await database.insert(taskKeys).values({ projectKey, number, taskId: task.id });
  await addTaskDetails(database, sample, { taskId: task.id, reporterId, assigneeId, lists });
  return task.id;
}

const countTasks = (list: readonly SampleTask[]): number =>
  list.reduce((total, { children = [] }) => total + 1 + countTasks(children), 0);

/** Returns whether the project was added. An existing one with the same key is left untouched. */
export async function addSampleProject(database: Database, sample: SampleProject) {
  return database.transaction(async (transaction) => {
    const project = await addProject(transaction, sample);
    if (!project) return false;

    await addMembers(transaction, project.id, sample);
    const lists = await addLists(transaction, project.id, sample);
    const reporterId = await personId(transaction, sample.lead);
    const total = countTasks(sample.tasks);
    const ranks = generateNKeysBetween(null, null, total);
    let number = 0;

    const addAll = async (list: readonly SampleTask[], parentId: string | null) => {
      for (const task of list) {
        number += 1;
        const taskId = await addTask(transaction, task, {
          ...{ projectId: project.id, projectKey: project.key, number, parentId, reporterId },
          rank: ranks[number - 1] ?? '',
          lists,
        });
        await addAll(task.children ?? [], taskId);
      }
    };
    await addAll(sample.tasks, null);
    const place = { projectId: project.id, projectKey: project.key };
    await addSprintHistory(transaction, place, sample, lists.added);
    await transaction
      .update(projects)
      .set({ nextTaskNumber: sql`${total} + 1` })
      .where(eq(projects.id, project.id));
    return true;
  });
}
