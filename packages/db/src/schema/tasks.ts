/** Tasks, every key a task ever had, and their labels, watchers and relations. */
import { sql, type SQL } from 'drizzle-orm';
import {
  check,
  customType,
  date,
  foreignKey,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { relationTypes, taskPriorities, taskTypes } from '@zensuite/contracts';
import { components, labels, milestones, projects, workflowStatuses } from './projects.ts';
import { sprints } from './sprints.ts';
import { users } from './users.ts';

export const taskType = pgEnum('task_type', taskTypes);
export const taskPriority = pgEnum('task_priority', taskPriorities);
export const relationType = pgEnum('relation_type', relationTypes);

export const searchVector = customType<{ data: string }>({ dataType: () => 'tsvector' });

/** Compared byte by byte, because ranks are generated in that order. */
const rankText = customType<{ data: string }>({ dataType: () => 'text COLLATE "C"' });

export const tasks = pgTable(
  'tasks',
  {
    id: uuid()
      .primaryKey()
      .default(sql`uuidv7()`),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    number: integer().notNull(),
    type: taskType().notNull(),
    title: text().notNull(),
    description: text().notNull().default(''),
    descriptionText: text('description_text').notNull().default(''),
    statusId: uuid('status_id').notNull(),
    priority: taskPriority().notNull().default('medium'),
    parentId: uuid('parent_id'),
    assigneeId: uuid('assignee_id').references(() => users.id, { onDelete: 'restrict' }),
    reporterId: uuid('reporter_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    componentId: uuid('component_id').references(() => components.id, { onDelete: 'set null' }),
    milestoneId: uuid('milestone_id').references(() => milestones.id, { onDelete: 'set null' }),
    sprintId: uuid('sprint_id').references(() => sprints.id, { onDelete: 'set null' }),
    points: smallint(),
    estimateMinutes: integer('estimate_minutes'),
    startDate: date('start_date'),
    dueDate: date('due_date'),
    rank: rankText().notNull(),
    version: integer().notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    search: searchVector().generatedAlwaysAs(
      (): SQL => sql`task_search_vector(${tasks.title}, ${tasks.descriptionText})`,
    ),
  },
  (table) => [
    unique('tasks_number_unique_in_project').on(table.projectId, table.number),
    foreignKey({
      name: 'tasks_status_belongs_to_project',
      columns: [table.projectId, table.statusId],
      foreignColumns: [workflowStatuses.projectId, workflowStatuses.id],
    }),
    foreignKey({ columns: [table.parentId], foreignColumns: [table.id] }).onDelete('set null'),
    check('tasks_points_range', sql`${table.points} BETWEEN 0 AND 1000`),
    check('tasks_estimate_positive', sql`${table.estimateMinutes} > 0`),
    check('tasks_due_after_start', sql`${table.dueDate} >= ${table.startDate}`),
    // The last two columns let a project's open and finished tasks be counted from the index alone.
    index('tasks_project_rank_index').on(
      table.projectId,
      table.rank,
      table.finishedAt,
      table.deletedAt,
    ),
    index('tasks_assignee_index').on(table.assigneeId),
    index('tasks_parent_index').on(table.parentId),
    index('tasks_sprint_index').on(table.sprintId),
    index('tasks_status_index').on(table.statusId),
    index('tasks_deleted_index')
      .on(table.deletedAt)
      .where(sql`${table.deletedAt} IS NOT NULL`),
    index('tasks_search_index').using('gin', table.search),
  ],
);

/** Keys stay here after a task moves or is purged, so they resolve and are never given out again. */
export const taskKeys = pgTable(
  'task_keys',
  {
    projectKey: text('project_key').notNull(),
    number: integer().notNull(),
    taskId: uuid('task_id').references(() => tasks.id, { onDelete: 'set null' }),
  },
  (table) => [
    primaryKey({ columns: [table.projectKey, table.number] }),
    index('task_keys_task_index').on(table.taskId),
  ],
);

const taskId = (name = 'task_id') =>
  uuid(name)
    .notNull()
    .references(() => tasks.id, { onDelete: 'cascade' });

export const taskLabels = pgTable(
  'task_labels',
  {
    taskId: taskId(),
    labelId: uuid('label_id')
      .notNull()
      .references(() => labels.id, { onDelete: 'cascade' }),
  },
  (table) => [
    primaryKey({ columns: [table.taskId, table.labelId] }),
    index('task_labels_label_index').on(table.labelId),
  ],
);

export const taskWatchers = pgTable(
  'task_watchers',
  {
    taskId: taskId(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.taskId, table.userId] })],
);

/** Stored once, from the source task's point of view. "Blocked by" is the same row read backwards. */
export const taskRelations = pgTable(
  'task_relations',
  {
    id: uuid()
      .primaryKey()
      .default(sql`uuidv7()`),
    type: relationType().notNull(),
    sourceId: taskId('source_id'),
    targetId: taskId('target_id'),
  },
  (table) => [
    unique('task_relations_unique').on(table.sourceId, table.targetId, table.type),
    index('task_relations_target_index').on(table.targetId),
    check('task_relations_between_two_tasks', sql`${table.sourceId} <> ${table.targetId}`),
  ],
);
