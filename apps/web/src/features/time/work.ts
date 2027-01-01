/** Names for what time is spent on: a task, or a project as a whole. */
import type { RecordedWork, WorkTarget } from '@zensuite/contracts';

export const targetOf = ({ project, task }: RecordedWork): WorkTarget => ({
  projectKey: project.key,
  taskKey: task?.key ?? null,
});

export const nameOfWork = ({ project, task }: RecordedWork) =>
  task ? `${task.key} ${task.title}` : project.name;

export const projectKeyOf = (taskKey: string) => taskKey.slice(0, taskKey.lastIndexOf('-'));
