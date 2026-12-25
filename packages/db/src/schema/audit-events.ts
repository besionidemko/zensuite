/** The append-only audit log. A trigger in the migrations blocks changes and deletion. */
import { sql } from 'drizzle-orm';
import { index, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import type { AuditAction } from '@zensuite/contracts';
import { users } from './users.ts';

export type AuditValues = Record<string, unknown>;

export const auditEvents = pgTable(
  'audit_events',
  {
    id: uuid()
      .primaryKey()
      .default(sql`uuidv7()`),
    occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull().defaultNow(),
    action: text().$type<AuditAction>().notNull(),
    actorId: uuid('actor_id').references(() => users.id, { onDelete: 'restrict' }),
    targetUserId: uuid('target_user_id').references(() => users.id, { onDelete: 'restrict' }),
    before: jsonb().$type<AuditValues>(),
    after: jsonb().$type<AuditValues>(),
    requestId: text('request_id'),
  },
  (table) => [
    index('audit_events_action_index').on(table.action, table.id),
    index('audit_events_target_user_index').on(table.targetUserId, table.id),
  ],
);
