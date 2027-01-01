/** One test per cell of the role table in the specification, written out independently of the code. */
import { describe, expect, it } from 'vitest';
import type { GlobalRole } from '@zensuite/contracts';
import {
  createActor,
  isPermitted,
  requirePermission,
  type PermissionSubject,
} from '../src/index.ts';
import type { PermissionAction } from '../src/access/role-permissions.ts';

const ACTOR_ID = 'actor';

const subjects = {
  own: { personId: ACTOR_ID, approverId: 'someone-else' },
  directReport: { personId: 'report', approverId: ACTOR_ID },
  stranger: { personId: 'stranger', approverId: 'someone-else' },
  ledProject: { personId: 'stranger', approverId: 'someone-else', projectLeadId: ACTOR_ID },
} satisfies Record<string, PermissionSubject>;

type SubjectName = keyof typeof subjects;
const everySubject = Object.keys(subjects) as SubjectName[];
const nothing: SubjectName[] = [];

type TableRow = [PermissionAction, Record<GlobalRole, SubjectName[]>];

/** For every action, whose records each role may act on. */
const table: TableRow[] = [
  ['manage_users', { admin: everySubject, hr: nothing, manager: nothing, member: nothing }],
  ['manage_integrations', { admin: everySubject, hr: nothing, manager: nothing, member: nothing }],
  ['view_audit_log', { admin: everySubject, hr: nothing, manager: nothing, member: nothing }],
  [
    'manage_employee_records',
    { admin: nothing, hr: everySubject, manager: nothing, member: nothing },
  ],
  ['view_own_employee_record', { admin: ['own'], hr: ['own'], manager: ['own'], member: ['own'] }],
  [
    'view_absence_dates',
    { admin: everySubject, hr: everySubject, manager: everySubject, member: everySubject },
  ],
  [
    'view_leave_details',
    { admin: ['own'], hr: everySubject, manager: ['own', 'directReport'], member: ['own'] },
  ],
  [
    'approve_leave',
    {
      admin: nothing,
      hr: ['directReport', 'stranger', 'ledProject'],
      manager: ['directReport'],
      member: nothing,
    },
  ],
  [
    'approve_timesheets',
    { admin: nothing, hr: nothing, manager: ['directReport'], member: nothing },
  ],
  [
    'manage_time_settings',
    { admin: everySubject, hr: everySubject, manager: nothing, member: nothing },
  ],
  [
    'view_time_reports',
    {
      admin: everySubject,
      hr: everySubject,
      manager: ['own', 'directReport', 'ledProject'],
      member: ['own'],
    },
  ],
  ['create_projects', { admin: everySubject, hr: nothing, manager: everySubject, member: nothing }],
];

function actorWith(role: GlobalRole) {
  return createActor(ACTOR_ID, role === 'member' ? [] : [role]);
}

const cells = table.flatMap(([action, expected]) =>
  (Object.keys(expected) as GlobalRole[]).map((role) => ({
    action,
    role,
    allowed: expected[role],
  })),
);

describe('role table', () => {
  it.each(cells)('$role: $action', ({ action, role, allowed }) => {
    const permitted = everySubject.filter((name) =>
      isPermitted(actorWith(role), action, subjects[name]),
    );
    expect(permitted).toEqual(everySubject.filter((name) => allowed.includes(name)));
  });

  it.each(['admin', 'hr', 'manager', 'member'] as const)(
    '%s: edit_tasks depends on the project role only',
    (role) => {
      const actor = actorWith(role);
      expect(isPermitted(actor, 'edit_tasks', { projectRole: 'lead' })).toBe(true);
      expect(isPermitted(actor, 'edit_tasks', { projectRole: 'contributor' })).toBe(true);
      expect(isPermitted(actor, 'edit_tasks', { projectRole: 'viewer' })).toBe(false);
      expect(isPermitted(actor, 'edit_tasks')).toBe(false);
    },
  );
});

describe('project access', () => {
  const projectRoles = ['lead', 'contributor', 'viewer', undefined] as const;
  const allowedRoles = (role: GlobalRole, action: PermissionAction) =>
    projectRoles.filter((projectRole) => isPermitted(actorWith(role), action, { projectRole }));

  it('lets Admins see and manage every project, member or not', () => {
    expect(allowedRoles('admin', 'view_project')).toEqual([...projectRoles]);
    expect(allowedRoles('admin', 'manage_project')).toEqual([...projectRoles]);
  });

  it.each(['hr', 'manager', 'member'] as const)(
    'lets %s see only their own projects and manage only those they lead',
    (role) => {
      expect(allowedRoles(role, 'view_project')).toEqual(['lead', 'contributor', 'viewer']);
      expect(allowedRoles(role, 'manage_project')).toEqual(['lead']);
    },
  );
});

describe('combined roles', () => {
  it('adds the permissions of every role held', () => {
    const actor = createActor(ACTOR_ID, ['admin', 'manager']);
    expect(isPermitted(actor, 'manage_users')).toBe(true);
    expect(isPermitted(actor, 'approve_timesheets', subjects.directReport)).toBe(true);
  });

  it('never allows approving your own records, even when you are your own approver', () => {
    const actor = createActor(ACTOR_ID, ['admin', 'hr', 'manager']);
    const ownRecord = { personId: ACTOR_ID, approverId: ACTOR_ID };
    expect(isPermitted(actor, 'approve_leave', ownRecord)).toBe(false);
    expect(isPermitted(actor, 'approve_timesheets', ownRecord)).toBe(false);
  });
});

describe('requirePermission', () => {
  it('throws a typed error when denied', () => {
    expect(() => requirePermission(actorWith('member'), 'manage_users')).toThrow(
      expect.objectContaining({ code: 'forbidden' }),
    );
  });
});
