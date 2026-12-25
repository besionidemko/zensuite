/** Checks requested task values and turns them into what is stored. */
import {
  finishedCategories,
  type StatusCategory,
  type TaskType,
  type UpdateTask,
} from '@zensuite/contracts';
import { components, milestones, tasks, type Database } from '@zensuite/db';
import { requireDatesInOrder } from '../projects/update-project.ts';
import { providedValues } from '../provided-values.ts';
import { readRichText } from '../rich-text.ts';
import {
  requireListEntries,
  requireMember,
  requireParent,
  requireStatus,
} from './task-references.ts';

export type TaskColumns = Partial<typeof tasks.$inferInsert>;
export type TaskValues = Omit<UpdateTask, 'version' | 'labelIds'>;

/** What the task looks like before the change; for a new task, its starting values. */
type Current = {
  projectId: string;
  type: TaskType;
  startDate: string | null;
  dueDate: string | null;
  finishedAt: Date | null;
};

/** Moving between two finished statuses keeps the original finishing time. */
export function finishedAtFor(category: StatusCategory, current: Date | null) {
  return finishedCategories.includes(category) ? (current ?? new Date()) : null;
}

async function requirePeopleAndLists(
  transaction: Database,
  projectId: string,
  { assigneeId, reporterId, componentId, milestoneId }: TaskValues,
) {
  if (assigneeId) await requireMember(transaction, projectId, assigneeId);
  if (reporterId) await requireMember(transaction, projectId, reporterId);
  if (componentId) await requireListEntries(transaction, projectId, components, [componentId]);
  if (milestoneId) await requireListEntries(transaction, projectId, milestones, [milestoneId]);
}

export async function toTaskColumns(
  transaction: Database,
  current: Current,
  { description, parentKey, ...values }: TaskValues,
): Promise<{ columns: TaskColumns; mentionedIds: string[] }> {
  const { projectId } = current;
  await requirePeopleAndLists(transaction, projectId, values);
  const columns: TaskColumns = providedValues(values);

  if (values.statusId) {
    const { category } = await requireStatus(transaction, projectId, values.statusId);
    columns.finishedAt = finishedAtFor(category, current.finishedAt);
  }
  if (parentKey !== undefined) {
    const type = values.type ?? current.type;
    columns.parentId = parentKey
      ? await requireParent(transaction, { projectId, type }, parentKey)
      : null;
  }
  const { startDate = current.startDate, dueDate = current.dueDate } = columns;
  requireDatesInOrder(startDate, dueDate);

  if (description === undefined) return { columns, mentionedIds: [] };
  const { html, text, mentionedIds } = readRichText(description);
  return { columns: { ...columns, description: html, descriptionText: text }, mentionedIds };
}
