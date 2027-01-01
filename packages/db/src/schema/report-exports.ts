/** Exported reports. Each file is private to the person who asked for it. */
import { sql } from 'drizzle-orm';
import { index, integer, jsonb, pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { exportFormats, exportStatuses, type ReportQuery } from '@zensuite/contracts';
import { users } from './users.ts';

export const exportFormat = pgEnum('export_format', exportFormats);
export const exportStatus = pgEnum('export_status', exportStatuses);

export const reportExports = pgTable(
  'report_exports',
  {
    id: uuid()
      .primaryKey()
      .default(sql`uuidv7()`),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    format: exportFormat().notNull(),
    report: jsonb().$type<ReportQuery>().notNull(),
    status: exportStatus().notNull().default('waiting'),
    attempts: integer().notNull().default(0),
    storageKey: text('storage_key').notNull().unique(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('report_exports_user_index').on(table.userId, table.id),
    index('report_exports_waiting_index')
      .on(table.id)
      .where(sql`${table.status} = 'waiting'`),
  ],
);
