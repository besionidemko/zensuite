/** Rules for time: the company's settings, holiday calendars and working hours per person. */
import { sql, type AnyColumn } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  uuid,
} from 'drizzle-orm/pg-core';
import { weekStarts } from '@zensuite/contracts';
import { users } from './users.ts';

export const weekStart = pgEnum('week_start', weekStarts);

/** Seven values from Monday to Sunday, each at most a whole day. */
const isMinutesByWeekday = (column: AnyColumn) =>
  sql`cardinality(${column}) = 7 AND 0 <= ALL (${column}) AND 1440 >= ALL (${column})`;

export const holidayCalendars = pgTable('holiday_calendars', {
  id: uuid()
    .primaryKey()
    .default(sql`uuidv7()`),
  name: text().notNull().unique(),
  version: integer().notNull().default(1),
});

export const holidays = pgTable(
  'holidays',
  {
    calendarId: uuid('calendar_id')
      .notNull()
      .references(() => holidayCalendars.id, { onDelete: 'cascade' }),
    day: date().notNull(),
    name: text().notNull(),
  },
  (table) => [primaryKey({ columns: [table.calendarId, table.day] })],
);

const holidayCalendarId = () =>
  uuid('holiday_calendar_id').references(() => holidayCalendars.id, { onDelete: 'set null' });

/** Always exactly one row, which the migration adds. */
export const timeSettings = pgTable(
  'time_settings',
  {
    isOnlyRow: boolean('is_only_row').primaryKey().default(true),
    weekStartsOn: weekStart('week_starts_on').notNull().default('monday'),
    minutesByWeekday: integer('minutes_by_weekday')
      .array()
      .notNull()
      .default([480, 480, 480, 480, 480, 0, 0]),
    overtimeAfterMinutes: integer('overtime_after_minutes').notNull().default(2400),
    isBillableByDefault: boolean('is_billable_by_default').notNull().default(true),
    submissionDueDays: smallint('submission_due_days').notNull().default(1),
    holidayCalendarId: holidayCalendarId(),
    fallbackApproverId: uuid('fallback_approver_id').references(() => users.id, {
      onDelete: 'restrict',
    }),
    version: integer().notNull().default(1),
  },
  (table) => [
    check('time_settings_only_one_row', sql`${table.isOnlyRow}`),
    check('time_settings_working_hours', isMinutesByWeekday(table.minutesByWeekday)),
    check('time_settings_overtime', sql`${table.overtimeAfterMinutes} BETWEEN 0 AND 10080`),
    check('time_settings_due_days', sql`${table.submissionDueDays} BETWEEN 0 AND 7`),
  ],
);

/** Only for people who differ from the company's rules. An empty value means the company's. */
export const workSchedules = pgTable(
  'work_schedules',
  {
    userId: uuid('user_id')
      .primaryKey()
      .references(() => users.id, { onDelete: 'cascade' }),
    minutesByWeekday: integer('minutes_by_weekday').array(),
    holidayCalendarId: holidayCalendarId(),
  },
  (table) => [check('work_schedules_working_hours', isMinutesByWeekday(table.minutesByWeekday))],
);
