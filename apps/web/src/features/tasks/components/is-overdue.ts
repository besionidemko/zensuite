/** Whether a task should have been finished by now. */
import { finishedCategories, type TaskSummary } from '@zensuite/contracts';

export function isOverdue(
  { dueDate, status }: Pick<TaskSummary, 'dueDate' | 'status'>,
  today: string,
) {
  return dueDate !== null && dueDate < today && !finishedCategories.includes(status.category);
}
