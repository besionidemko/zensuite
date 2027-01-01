/**
 * The company's role table as data: for each action, whose records
 * each global role reaches. Anything not listed is denied.
 */
import type { GlobalRole } from '@zensuite/contracts';

/**
 * - `anyone`: every record
 * - `direct_reports`: people this person approves for
 * - `direct_reports_and_led_projects`: the above, plus projects they lead
 * - `self`: only their own record
 * - `project_member`, `project_editor`, `project_lead`: projects where they hold any role,
 *   may change tasks, or lead
 */
export type Reach =
  | 'anyone'
  | 'direct_reports'
  | 'direct_reports_and_led_projects'
  | 'self'
  | 'project_member'
  | 'project_editor'
  | 'project_lead'
  | 'nobody';

export const rolePermissions = {
  manage_users: { admin: 'anyone', hr: 'nobody', manager: 'nobody', member: 'nobody' },
  manage_integrations: { admin: 'anyone', hr: 'nobody', manager: 'nobody', member: 'nobody' },
  view_audit_log: { admin: 'anyone', hr: 'nobody', manager: 'nobody', member: 'nobody' },
  manage_employee_records: { admin: 'nobody', hr: 'anyone', manager: 'nobody', member: 'nobody' },
  view_own_employee_record: { admin: 'self', hr: 'self', manager: 'self', member: 'self' },
  view_absence_dates: { admin: 'anyone', hr: 'anyone', manager: 'anyone', member: 'anyone' },
  view_leave_details: { admin: 'nobody', hr: 'anyone', manager: 'direct_reports', member: 'self' },
  approve_leave: { admin: 'nobody', hr: 'anyone', manager: 'direct_reports', member: 'nobody' },
  approve_timesheets: {
    admin: 'nobody',
    hr: 'nobody',
    manager: 'direct_reports',
    member: 'nobody',
  },
  manage_time_settings: { admin: 'anyone', hr: 'anyone', manager: 'nobody', member: 'nobody' },
  view_time_reports: {
    admin: 'anyone',
    hr: 'anyone',
    manager: 'direct_reports_and_led_projects',
    member: 'self',
  },
  create_projects: { admin: 'anyone', hr: 'nobody', manager: 'anyone', member: 'nobody' },
  view_project: {
    admin: 'anyone',
    hr: 'project_member',
    manager: 'project_member',
    member: 'project_member',
  },
  manage_project: {
    admin: 'anyone',
    hr: 'project_lead',
    manager: 'project_lead',
    member: 'project_lead',
  },
  edit_tasks: {
    admin: 'project_editor',
    hr: 'project_editor',
    manager: 'project_editor',
    member: 'project_editor',
  },
} as const satisfies Record<string, Record<GlobalRole, Reach>>;

export type PermissionAction = keyof typeof rolePermissions;

/** Actions nobody may perform on their own record, whatever their role. */
export const actionsForbiddenOnSelf: ReadonlySet<PermissionAction> = new Set([
  'approve_leave',
  'approve_timesheets',
]);
