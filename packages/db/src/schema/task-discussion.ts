/** What gathers around a task: checklist, comments, files, history, notifications, saved views. */
import { sql, type SQL } from 'drizzle-orm';
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import {
  activityFields,
  notificationKinds,
  reactionNames,
  taskViews,
  type CreateSavedView,
} from '@zensuite/contracts';
import { projects } from './projects.ts';
import { searchVector, tasks } from './tasks.ts';
import { users } from './users.ts';

export const activityField = pgEnum('activity_field', activityFields);
export const notificationKind = pgEnum('notification_kind', notificationKinds);
export const reactionName = pgEnum('reaction_name', reactionNames);
export const taskView = pgEnum('task_view', taskViews);

const id = () =>
  uuid()
    .primaryKey()
    .default(sql`uuidv7()`);
const taskId = () =>
  uuid('task_id')
    .notNull()
    .references(() => tasks.id, { onDelete: 'cascade' });
const userId = (name: string) =>
  uuid(name)
    .notNull()
    .references(() => users.id, { onDelete: 'restrict' });
const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

export const checklistItems = pgTable(
  'checklist_items',
  {
    id: id(),
    taskId: taskId(),
    text: text().notNull(),
    isDone: boolean('is_done').notNull().default(false),
    position: integer().notNull(),
  },
  (table) => [index('checklist_items_task_index').on(table.taskId, table.position, table.isDone)],
);

export const comments = pgTable(
  'comments',
  {
    id: id(),
    taskId: taskId(),
    authorId: userId('author_id'),
    body: text().notNull(),
    bodyText: text('body_text').notNull(),
    createdAt: createdAt(),
    editedAt: timestamp('edited_at', { withTimezone: true }),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    search: searchVector().generatedAlwaysAs(
      (): SQL => sql`task_search_vector('', ${comments.bodyText})`,
    ),
  },
  (table) => [
    index('comments_task_index').on(table.taskId, table.id, table.deletedAt),
    index('comments_search_index').using('gin', table.search),
  ],
);

export const commentReactions = pgTable(
  'comment_reactions',
  {
    commentId: uuid('comment_id')
      .notNull()
      .references(() => comments.id, { onDelete: 'cascade' }),
    userId: userId('user_id'),
    name: reactionName().notNull(),
  },
  (table) => [primaryKey({ columns: [table.commentId, table.userId, table.name] })],
);

export const attachments = pgTable(
  'attachments',
  {
    id: id(),
    taskId: taskId(),
    uploadedBy: userId('uploaded_by'),
    fileName: text('file_name').notNull(),
    contentType: text('content_type').notNull(),
    size: integer().notNull(),
    storageKey: text('storage_key').notNull().unique(),
    createdAt: createdAt(),
    /** Empty until the storage confirms that the whole file arrived. */
    uploadedAt: timestamp('uploaded_at', { withTimezone: true }),
  },
  // Counted for every card on a board, so here and below the index holds all a count needs.
  (table) => [index('attachments_task_index').on(table.taskId, table.uploadedAt)],
);

export const taskActivity = pgTable(
  'task_activity',
  {
    id: id(),
    taskId: taskId(),
    actorId: userId('actor_id'),
    field: activityField().notNull(),
    /** Readable text, so history still makes sense after a status or label is renamed or removed. */
    before: text(),
    after: text(),
    createdAt: createdAt(),
  },
  (table) => [index('task_activity_task_index').on(table.taskId, table.id)],
);

export const notifications = pgTable(
  'notifications',
  {
    id: id(),
    userId: userId('user_id'),
    kind: notificationKind().notNull(),
    /** Empty for messages about a week or an export. */
    taskId: uuid('task_id').references(() => tasks.id, { onDelete: 'cascade' }),
    /** Empty for messages from ZenSuite itself. */
    actorId: uuid('actor_id').references(() => users.id, { onDelete: 'restrict' }),
    weekStart: date('week_start'),
    createdAt: createdAt(),
    readAt: timestamp('read_at', { withTimezone: true }),
  },
  (table) => [index('notifications_user_index').on(table.userId, table.id)],
);

export const savedViews = pgTable(
  'saved_views',
  {
    id: id(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    ownerId: userId('owner_id'),
    name: text().notNull(),
    isShared: boolean('is_shared').notNull(),
    view: taskView().notNull(),
    /** The filters, sorting and grouping, exactly as they appear in the address bar. */
    search: jsonb().$type<CreateSavedView['search']>().notNull(),
  },
  (table) => [index('saved_views_project_index').on(table.projectId)],
);
