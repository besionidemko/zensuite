/** Lists audit entries, newest first, for people allowed to read the log. */
import { and, desc, eq, lt } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { AuditEvent, AuditQuery, Page } from '@zensuite/contracts';
import { auditEvents, users } from '@zensuite/db';
import { requirePermission } from '../access/is-permitted.ts';
import type { ActorContext } from '../context.ts';
import { decodeIdCursor, encodeCursor, toPage } from '../cursor.ts';

const actorUser = alias(users, 'actor_user');
const targetUser = alias(users, 'target_user');

export async function listAuditEvents(
  { database, actor }: ActorContext,
  query: AuditQuery,
): Promise<Page<AuditEvent>> {
  requirePermission(actor, 'view_audit_log');

  const rows = await database
    .select({
      event: auditEvents,
      actor: { id: actorUser.id, fullName: actorUser.fullName },
      targetUser: { id: targetUser.id, fullName: targetUser.fullName },
    })
    .from(auditEvents)
    .leftJoin(actorUser, eq(actorUser.id, auditEvents.actorId))
    .leftJoin(targetUser, eq(targetUser.id, auditEvents.targetUserId))
    .where(
      and(
        query.action ? eq(auditEvents.action, query.action) : undefined,
        query.cursor ? lt(auditEvents.id, decodeIdCursor(query.cursor)) : undefined,
      ),
    )
    .orderBy(desc(auditEvents.id))
    .limit(query.limit + 1);

  return toPage(
    rows,
    query.limit,
    (row) => ({
      id: row.event.id,
      occurredAt: row.event.occurredAt.toISOString(),
      action: row.event.action,
      actor: row.actor,
      targetUser: row.targetUser,
      before: row.event.before,
      after: row.event.after,
    }),
    (row) => encodeCursor(row.event.id),
  );
}
