/** Writes one audit entry. Call it inside the transaction that makes the change. */
import type { AuditAction } from '@zensuite/contracts';
import { auditEvents, type AuditValues, type Database } from '@zensuite/db';
import { redactSensitive } from './redact.ts';

type NewAuditEvent = {
  action: AuditAction;
  requestId: string;
  actorId?: string;
  targetUserId?: string;
  before?: AuditValues;
  after?: AuditValues;
};

export async function recordAuditEvent(database: Database, event: NewAuditEvent) {
  await database.insert(auditEvents).values({
    action: event.action,
    requestId: event.requestId,
    actorId: event.actorId ?? null,
    targetUserId: event.targetUserId ?? null,
    before: event.before ? redactSensitive(event.before) : null,
    after: event.after ? redactSensitive(event.after) : null,
  });
}
