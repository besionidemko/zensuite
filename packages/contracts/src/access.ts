/** Global roles and the capabilities the web app uses to decide what to show. */
import * as z from 'zod';
import { elevatedRoles, globalRoles } from './values.ts';

export const globalRoleSchema = z.enum(globalRoles);
export const elevatedRoleSchema = z.enum(elevatedRoles);

/** Hints for the interface only. The server checks every request again. */
export const capabilitiesSchema = z.object({
  approveTimesheets: z.boolean(),
  createProjects: z.boolean(),
  manageTimeSettings: z.boolean(),
  manageUsers: z.boolean(),
  viewAuditLog: z.boolean(),
});
export type Capabilities = z.infer<typeof capabilitiesSchema>;
