/** Shows what a change will look like before the server has confirmed it. */
import type { ProjectDetail, TaskSummary, UpdateTask } from '@zensuite/contracts';

export type TaskChanges = Omit<UpdateTask, 'version'>;

type ProjectLists = Pick<ProjectDetail, 'statuses' | 'labels' | 'members'>;

/** Fields that look the same in a request and in a task. */
const plainFields = [
  ...(['title', 'type', 'priority', 'componentId', 'sprintId', 'milestoneId'] as const),
  ...(['points', 'estimateMinutes', 'startDate', 'dueDate'] as const),
];

export function previewChanges(changes: TaskChanges, project: ProjectLists): Partial<TaskSummary> {
  const { statusId, assigneeId, reporterId, labelIds } = changes;
  const status = project.statuses.find(({ id }) => id === statusId);
  const personWith = (id: string | null | undefined) =>
    project.members.find((member) => member.id === id);
  const assignee = personWith(assigneeId);
  const reporter = personWith(reporterId);
  const plain = Object.fromEntries(
    plainFields.filter((field) => field in changes).map((field) => [field, changes[field]]),
  );

  return {
    ...plain,
    ...(status && { status: { id: status.id, name: status.name, category: status.category } }),
    ...(assigneeId === null && { assignee: null }),
    ...(assignee && { assignee }),
    ...(reporter && { reporter }),
    ...(labelIds && { labels: project.labels.filter(({ id }) => labelIds.includes(id)) }),
    // Only the server knows whether the task was in the sprint when it started.
    ...(changes.sprintId !== undefined && { wasAddedToSprint: false }),
    // The title of a new parent is not known here, so it appears with the server's answer.
    ...(changes.parentKey === null && { parent: null }),
  };
}
