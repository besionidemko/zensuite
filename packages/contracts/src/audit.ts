/** Audit log entries and the filters administrators can apply to them. */
import * as z from 'zod';
import { pageOf, pageQuerySchema } from './pagination.ts';
import { personReferenceSchema } from './shared-fields.ts';
import { auditActions } from './values.ts';

export const auditActionSchema = z.enum(auditActions);

const auditValuesSchema = z.record(z.string(), z.unknown()).nullable();

export const auditEventSchema = z.object({
  id: z.uuid(),
  occurredAt: z.iso.datetime(),
  action: auditActionSchema,
  actor: personReferenceSchema.nullable(),
  targetUser: personReferenceSchema.nullable(),
  before: auditValuesSchema,
  after: auditValuesSchema,
});
export type AuditEvent = z.infer<typeof auditEventSchema>;

export const auditQuerySchema = pageQuerySchema.extend({
  action: auditActionSchema.optional(),
});
export type AuditQuery = z.infer<typeof auditQuerySchema>;

export const auditPageSchema = pageOf(auditEventSchema);
