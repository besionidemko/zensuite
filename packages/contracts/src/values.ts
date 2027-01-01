/**
 * Every fixed set of values and its type. Kept free of Zod, so the web app
 * can use them without downloading a validation library.
 */
export const globalRoles = ['admin', 'hr', 'manager', 'member'] as const;
export type GlobalRole = (typeof globalRoles)[number];

/** Roles that are granted explicitly. Everyone is a member without being granted it. */
export const elevatedRoles = ['admin', 'hr', 'manager'] as const;
export type ElevatedRole = (typeof elevatedRoles)[number];

export const userStatuses = ['active', 'deactivated'] as const;
export type UserStatus = (typeof userStatuses)[number];

export const locales = ['en', 'sq'] as const;
export type Locale = (typeof locales)[number];

export const themes = ['system', 'light', 'dark'] as const;
export type Theme = (typeof themes)[number];

export const densities = ['comfortable', 'compact'] as const;
export type Density = (typeof densities)[number];

export const identityProviderIds = ['google', 'microsoft'] as const;
export type IdentityProviderId = (typeof identityProviderIds)[number];

export const auditActions = [
  'sign_in.succeeded',
  'sign_in.refused',
  'sign_out',
  'user.created',
  'user.roles_changed',
  'user.deactivated',
  'user.reactivated',
  'user.sessions_ended',
  'timesheet.approved',
  'timesheet.rejected',
  'timesheet.correction_requested',
  'timesheet.correction_approved',
  'timesheet.correction_rejected',
  'time_settings.changed',
  'work_schedule.changed',
  'holiday_calendar.changed',
  'report.exported',
] as const;
export type AuditAction = (typeof auditActions)[number];

export const errorCodes = [
  'invalid_request',
  'unauthenticated',
  'forbidden',
  'untrusted_origin',
  'not_found',
  'stale_version',
  'own_account_locked',
  'last_admin',
  'has_direct_reports',
  'account_deactivated',
  'domain_not_allowed',
  'sign_in_failed',
  'rate_limited',
  'project_key_taken',
  'lead_required',
  'not_a_member',
  'invalid_parent',
  'upload_incomplete',
  'sprint_already_active',
  'sprint_completed',
  'timesheet_locked',
  'day_too_long',
  'future_time',
  'timer_running',
  'no_approver',
  'correction_pending',
  'week_start_in_use',
  'export_too_large',
  'internal',
] as const;
export type ErrorCode = (typeof errorCodes)[number];
