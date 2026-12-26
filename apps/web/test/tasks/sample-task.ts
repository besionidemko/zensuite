/** Builds tasks for tests, which name only the values they care about. */
import type { TaskSummary } from '@zensuite/contracts';

export const toDo = { id: 'todo', name: 'To do', category: 'to_do' } as const;
export const inProgress = { id: 'doing', name: 'In progress', category: 'in_progress' } as const;
export const statuses = [toDo, inProgress].map((status) => ({ ...status, wipLimit: null }));

export const mira = { id: 'mira', fullName: 'Mira Leka' };
export const arben = { id: 'arben', fullName: 'Arben Hoxha' };

const CREATED_AT = '2026-07-01T08:00:00.000Z';

export function sampleTask(key: string, values: Partial<TaskSummary> = {}): TaskSummary {
  const [projectKey = ''] = key.split('-');
  return {
    id: `id of ${key}`,
    key,
    projectKey,
    type: 'feature',
    title: `Title of ${key}`,
    status: toDo,
    priority: 'medium',
    assignee: null,
    reporter: mira,
    labels: [],
    componentId: null,
    milestoneId: null,
    sprintId: null,
    wasAddedToSprint: false,
    parent: null,
    points: null,
    estimateMinutes: null,
    startDate: null,
    dueDate: null,
    rank: 'a0',
    checklist: { done: 0, total: 0 },
    commentCount: 0,
    attachmentCount: 0,
    version: 1,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    ...values,
  };
}
