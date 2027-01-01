/** Summarises permissions so the web app can hide what a person cannot use. */
import type { Capabilities } from '@zensuite/contracts';
import type { Actor } from './actor.ts';
import { isPermitted } from './is-permitted.ts';

export function capabilitiesOf(actor: Actor): Capabilities {
  return {
    approveTimesheets: isPermitted(actor, 'approve_timesheets', { approverId: actor.userId }),
    createProjects: isPermitted(actor, 'create_projects'),
    manageTimeSettings: isPermitted(actor, 'manage_time_settings'),
    manageUsers: isPermitted(actor, 'manage_users'),
    viewAuditLog: isPermitted(actor, 'view_audit_log'),
  };
}
