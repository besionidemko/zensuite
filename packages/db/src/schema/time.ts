/** Recorded time: running timers, entries, the weeks they belong to and their corrections. */
import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { correctionStatuses, timesheetStatuses } from '@zensuite/contracts';
import { projects } from './projects.ts';
import { tasks } from './tasks.ts';
import { users } from './users.ts';

export const timesheetStatus = pgEnum('timesheet_status', timesheetStatuses);
export const correctionStatus = pgEnum('correction_status', correctionStatuses);

const id = () =>
  uuid()
    .primaryKey()
    .default(sql`uuidv7()`);
const instant = (name: string) => timestamp(name, { withTimezone: true });
const person = (name: string) => uuid(name).references(() => users.id, { onDelete: 'restrict' });

/** Recorded time is evidence, so what it was spent on cannot be removed for good. */
const work = {
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'restrict' }),
  taskId: uuid('task_id').references(() => tasks.id, { onDelete: 'restrict' }),
  isBillable: boolean('is_billable').notNull(),
};

/** The person is the key, so nobody can have two timers. */
export const runningTimers = pgTable(
  'running_timers',
  {
    userId: uuid('user_id')
      .primaryKey()
      .references(() => users.id, { onDelete: 'restrict' }),
    ...work,
    note: text().notNull().default(''),
    startedAt: instant('started_at').notNull(),
  },
  (table) => [
    index('running_timers_project_index').on(table.projectId),
    index('running_timers_task_index').on(table.taskId),
  ],
);

export const timesheets = pgTable(
  'timesheets',
  {
    id: id(),
    userId: person('user_id').notNull(),
    weekStart: date('week_start').notNull(),
    status: timesheetStatus().notNull().default('draft'),
    submittedAt: instant('submitted_at'),
    decidedAt: instant('decided_at'),
    decidedBy: person('decided_by'),
    comment: text().notNull().default(''),
    version: integer().notNull().default(1),
  },
  (table) => [
    unique('timesheets_one_per_week').on(table.userId, table.weekStart),
    // Lets entries refer to the week and the person together, so they always match.
    unique('timesheets_id_and_user').on(table.id, table.userId),
    index('timesheets_submitted_index')
      .on(table.userId)
      .where(sql`${table.status} = 'submitted'`),
    check('timesheets_not_own_decision', sql`${table.decidedBy} <> ${table.userId}`),
    check(
      'timesheets_decided_by_someone',
      sql`${table.status} NOT IN ('approved', 'rejected') OR ${table.decidedBy} IS NOT NULL`,
    ),
    check(
      'timesheets_rejected_with_comment',
      sql`${table.status} <> 'rejected' OR ${table.comment} <> ''`,
    ),
  ],
);

/** A constraint in the migration also keeps entries of timers from overlapping. */
export const timeEntries = pgTable(
  'time_entries',
  {
    id: id(),
    timesheetId: uuid('timesheet_id').notNull(),
    userId: person('user_id').notNull(),
    ...work,
    day: date().notNull(),
    minutes: integer().notNull(),
    note: text().notNull().default(''),
    startedAt: instant('started_at'),
    endedAt: instant('ended_at'),
  },
  (table) => [
    foreignKey({
      name: 'time_entries_belong_to_week_of_person',
      columns: [table.timesheetId, table.userId],
      foreignColumns: [timesheets.id, timesheets.userId],
    }),
    check('time_entries_minutes_range', sql`${table.minutes} BETWEEN 1 AND 1440`),
    check('time_entries_end_after_start', sql`${table.endedAt} > ${table.startedAt}`),
    check(
      'time_entries_both_ends_or_none',
      sql`(${table.startedAt} IS NULL) = (${table.endedAt} IS NULL)`,
    ),
    index('time_entries_timesheet_index').on(table.timesheetId),
    index('time_entries_user_day_index').on(table.userId, table.day),
    index('time_entries_task_index').on(table.taskId, table.day),
    index('time_entries_project_index').on(table.projectId, table.day),
    // Holds everything a report adds up, so the table itself is not read.
    index('time_entries_report_index').on(
      table.day,
      table.userId,
      table.projectId,
      table.taskId,
      table.isBillable,
      table.minutes,
    ),
  ],
);

export const timesheetCorrections = pgTable(
  'timesheet_corrections',
  {
    id: id(),
    timesheetId: uuid('timesheet_id')
      .notNull()
      .references(() => timesheets.id, { onDelete: 'restrict' }),
    status: correctionStatus().notNull().default('pending'),
    reason: text().notNull(),
    requestedAt: instant('requested_at').notNull().defaultNow(),
    decidedAt: instant('decided_at'),
    decidedBy: person('decided_by'),
    comment: text().notNull().default(''),
  },
  (table) => [
    index('timesheet_corrections_timesheet_index').on(table.timesheetId),
    uniqueIndex('timesheet_corrections_one_pending')
      .on(table.timesheetId)
      .where(sql`${table.status} = 'pending'`),
    check(
      'timesheet_corrections_decided_by_someone',
      sql`(${table.status} = 'pending') = (${table.decidedBy} IS NULL)`,
    ),
  ],
);

/** The original and the corrected total of each cell, kept whatever was decided. */
export const correctedCells = pgTable(
  'corrected_cells',
  {
    id: id(),
    correctionId: uuid('correction_id')
      .notNull()
      .references(() => timesheetCorrections.id, { onDelete: 'cascade' }),
    ...work,
    day: date().notNull(),
    minutesBefore: integer('minutes_before').notNull(),
    minutesAfter: integer('minutes_after').notNull(),
  },
  (table) => [
    index('corrected_cells_correction_index').on(table.correctionId),
    index('corrected_cells_project_index').on(table.projectId),
    index('corrected_cells_task_index').on(table.taskId),
    check(
      'corrected_cells_minutes_range',
      sql`${table.minutesBefore} BETWEEN 0 AND 1440 AND ${table.minutesAfter} BETWEEN 0 AND 1440`,
    ),
  ],
);

/** Remembers each reminder, so nobody gets the same one twice. */
export const sentReminders = pgTable(
  'sent_reminders',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    kind: text().$type<'timesheet_due' | 'approvals_waiting'>().notNull(),
    /** The week that is due, or the day an approver was reminded. */
    day: date().notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.kind, table.day] })],
);
