/** Changes pushed to open browsers. Types only: the server is the one source of these messages. */
import type { TaskSummary } from './tasks.ts';

export type LiveEvent =
  /** `previousKey` is set when the task moved here from another project. */
  | { type: 'task.saved'; task: TaskSummary; previousKey?: string }
  | { type: 'task.removed'; taskKey: string; projectKey: string }
  | { type: 'task.discussion_changed'; taskKey: string }
  | { type: 'project.changed'; projectKey: string }
  | { type: 'notifications.changed' }
  /** The person's timer or one of their weeks. */
  | { type: 'time.changed' }
  | { type: 'approvals.changed' }
  | { type: 'exports.changed' };

/** Who receives an event. The API adds everyone allowed to see every project. */
export type LiveAudience = { projectId: string } | { userId: string };

export type LiveMessage =
  | { audience: LiveAudience; event: LiveEvent }
  /** What this person may see changed, so their connections start again. */
  | { accessChangedFor: string };
