/** The single place that decides whether someone may do something. Denies by default. */
import type { ProjectRole } from '@zensuite/contracts';
import { DomainError } from '../domain-error.ts';
import type { Actor } from './actor.ts';
import {
  actionsForbiddenOnSelf,
  rolePermissions,
  type PermissionAction,
  type Reach,
} from './role-permissions.ts';

/** Facts about the record being acted on. Leave out what does not apply. */
export type PermissionSubject = {
  /** The person the record belongs to. */
  personId?: string;
  /** That person's manager, or the fallback approver when they have none. */
  approverId?: string;
  /** Who leads the project the record belongs to. */
  projectLeadId?: string;
  /** The actor's own role in that project. */
  projectRole?: ProjectRole | undefined;
};

function reaches(reach: Reach, actor: Actor, subject: PermissionSubject): boolean {
  switch (reach) {
    case 'anyone':
      return true;
    case 'self':
      return subject.personId === actor.userId;
    case 'direct_reports':
      return subject.approverId === actor.userId;
    case 'direct_reports_and_led_projects':
      return subject.approverId === actor.userId || subject.projectLeadId === actor.userId;
    case 'project_member':
      return subject.projectRole !== undefined;
    case 'project_lead':
      return subject.projectRole === 'lead';
    case 'project_editor':
      return subject.projectRole === 'lead' || subject.projectRole === 'contributor';
    case 'nobody':
      return false;
  }
}

export function isPermitted(
  actor: Actor,
  action: PermissionAction,
  subject: PermissionSubject = {},
): boolean {
  if (actionsForbiddenOnSelf.has(action) && subject.personId === actor.userId) return false;
  return actor.roles.some((role) => reaches(rolePermissions[action][role], actor, subject));
}

export function requirePermission(
  actor: Actor,
  action: PermissionAction,
  subject: PermissionSubject = {},
) {
  if (!isPermitted(actor, action, subject)) {
    throw new DomainError('forbidden', 'You do not have permission to do this.');
  }
}
