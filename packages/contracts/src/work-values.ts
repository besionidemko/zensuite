/** Fixed sets of values for projects and tasks. Free of Zod, like values.ts, for the web app. */
export const projectStatuses = ['planned', 'active', 'on_hold', 'completed'] as const;
export type ProjectStatus = (typeof projectStatuses)[number];

export const projectRoles = ['lead', 'contributor', 'viewer'] as const;
export type ProjectRole = (typeof projectRoles)[number];

/** Names of color tokens in the design system, never raw colors. */
export const colorNames = [
  'gray',
  'red',
  'orange',
  'yellow',
  'green',
  'teal',
  'blue',
  'purple',
] as const;
export type ColorName = (typeof colorNames)[number];

/** Reports and automations use these, never the name a project gave a status. */
export const statusCategories = [
  'backlog',
  'to_do',
  'in_progress',
  'in_review',
  'done',
  'cancelled',
] as const;
export type StatusCategory = (typeof statusCategories)[number];

export const finishedCategories: readonly StatusCategory[] = ['done', 'cancelled'];

/** A sprint only ever moves forward through these. */
export const sprintStatuses = ['planned', 'active', 'completed'] as const;
export type SprintStatus = (typeof sprintStatuses)[number];

/** What became of a task by the time its sprint closed. */
export const sprintOutcomes = ['completed', 'unfinished', 'cancelled', 'removed'] as const;
export type SprintOutcome = (typeof sprintOutcomes)[number];

/** Ordered from the largest to the smallest kind of work. */
export const taskTypes = ['epic', 'feature', 'story', 'task', 'bug'] as const;
export type TaskType = (typeof taskTypes)[number];

const hierarchyLevels: Record<TaskType, number> = {
  epic: 0,
  feature: 1,
  story: 2,
  task: 3,
  bug: 3,
};

/** A parent is always a larger kind of work, which also rules out circles. */
export function canBeParentOf(parent: TaskType, child: TaskType) {
  return hierarchyLevels[parent] < hierarchyLevels[child];
}

/** Ordered from most to least urgent. */
export const taskPriorities = ['urgent', 'high', 'medium', 'low'] as const;
export type TaskPriority = (typeof taskPriorities)[number];

export const relationTypes = ['blocks', 'relates_to', 'duplicates'] as const;
export type RelationType = (typeof relationTypes)[number];

/** A relation as seen from one of its two tasks. */
export const relationKinds = [
  'blocks',
  'blocked_by',
  'relates_to',
  'duplicates',
  'duplicated_by',
] as const;
export type RelationKind = (typeof relationKinds)[number];

export const reactionNames = ['thumbs_up', 'heart', 'celebrate', 'eyes', 'check'] as const;
export type ReactionName = (typeof reactionNames)[number];

export const notificationKinds = [
  'assigned',
  'mentioned',
  'commented',
  'status_changed',
  'timesheet_due',
  'timesheet_approved',
  'timesheet_rejected',
  'correction_approved',
  'correction_rejected',
  'approvals_waiting',
  'export_ready',
  'export_failed',
] as const;
export type NotificationKind = (typeof notificationKinds)[number];

export const taskViews = ['board', 'list', 'backlog', 'timeline', 'calendar'] as const;
export type TaskView = (typeof taskViews)[number];

export const taskSorts = ['rank', 'updated', 'created', 'due', 'priority', 'title'] as const;
export type TaskSort = (typeof taskSorts)[number];

export const taskGroupings = ['none', 'status', 'assignee', 'priority', 'type'] as const;
export type TaskGrouping = (typeof taskGroupings)[number];

/** The parts of a task whose changes appear in its history. */
export const activityFields = [
  'created',
  'title',
  'description',
  'type',
  'status',
  'priority',
  'assignee',
  'reporter',
  'parent',
  'component',
  'sprint',
  'milestone',
  'labels',
  'points',
  'estimate',
  'start_date',
  'due_date',
  'project',
  'checklist',
  'attachment',
  'relation',
  'deleted',
  'restored',
] as const;
export type ActivityField = (typeof activityFields)[number];

/** Files people may attach. Anything a browser could run as a page is left out. */
export const attachmentTypes = [
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
  'application/pdf',
  'text/plain',
  'text/csv',
  'application/zip',
  'video/mp4',
  'application/msword',
  'application/vnd.ms-excel',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
] as const;
export type AttachmentType = (typeof attachmentTypes)[number];

export const MAXIMUM_ATTACHMENT_BYTES = 50 * 1024 * 1024;
export const TRASH_DAYS = 30;
export const MAXIMUM_BULK_TASKS = 100;
