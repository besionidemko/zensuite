/** Sprints, what each committed to, how it stood every day, and its final report. */
import { sql } from 'drizzle-orm';
import {
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { sprintStatuses, type SprintReport } from '@zensuite/contracts';
import { projects } from './projects.ts';

export const sprintStatus = pgEnum('sprint_status', sprintStatuses);

export const sprints = pgTable(
  'sprints',
  {
    id: uuid()
      .primaryKey()
      .default(sql`uuidv7()`),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    name: text().notNull(),
    goal: text().notNull().default(''),
    status: sprintStatus().notNull().default('planned'),
    startDate: date('start_date').notNull(),
    endDate: date('end_date').notNull(),
    version: integer().notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('sprints_project_index').on(table.projectId, table.startDate),
    uniqueIndex('sprints_one_active_per_project')
      .on(table.projectId)
      .where(sql`${table.status} = 'active'`),
    check('sprints_end_after_start', sql`${table.endDate} >= ${table.startDate}`),
  ],
);

const sprintId = () =>
  uuid('sprint_id')
    .notNull()
    .references(() => sprints.id, { onDelete: 'cascade' });

/** A copy of each task as it was at the start, so the commitment outlives a purged task. */
export const sprintCommitments = pgTable(
  'sprint_commitments',
  {
    sprintId: sprintId(),
    /** Deliberately without a foreign key: purging a task must not shrink a commitment. */
    taskId: uuid('task_id').notNull(),
    taskKey: text('task_key').notNull(),
    title: text().notNull(),
    points: smallint(),
    estimateMinutes: integer('estimate_minutes'),
  },
  (table) => [primaryKey({ columns: [table.sprintId, table.taskId] })],
);

/** Cancelled work is in neither total. */
export const sprintDailySnapshots = pgTable(
  'sprint_daily_snapshots',
  {
    sprintId: sprintId(),
    day: date().notNull(),
    scopePoints: integer('scope_points').notNull(),
    scopeMinutes: integer('scope_minutes').notNull(),
    scopeTasks: integer('scope_tasks').notNull(),
    donePoints: integer('done_points').notNull(),
    doneMinutes: integer('done_minutes').notNull(),
    doneTasks: integer('done_tasks').notNull(),
  },
  (table) => [primaryKey({ columns: [table.sprintId, table.day] })],
);

/** The database refuses to change a report. It disappears only together with its sprint. */
export const sprintReports = pgTable('sprint_reports', {
  sprintId: uuid('sprint_id')
    .primaryKey()
    .references(() => sprints.id, { onDelete: 'cascade' }),
  report: jsonb().$type<SprintReport>().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
