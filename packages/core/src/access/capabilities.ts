/** Summarises permissions so the web app can hide what a person cannot use. */
import type { Capabilities } from '@zensuite/contracts';
import type { Actor } from './actor.ts';
import { isPermitted } from './is-permitted.ts';

export function capabilitiesOf(actor: Actor): Capabilities {
  return {
    createProjects: isPermitted(actor, 'create_projects'),
    manageUsers: isPermitted(actor, 'manage_users'),
    viewAuditLog: isPermitted(actor, 'view_audit_log'),
  };
}
