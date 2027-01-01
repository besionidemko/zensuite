/** Areas of the app and who sees them. Areas appear here only once they exist. */
import {
  CalendarClock,
  ChartColumn,
  ClipboardCheck,
  Clock,
  FolderKanban,
  House,
  ListChecks,
  ScrollText,
  SlidersHorizontal,
  UserCog,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { LinkProps } from '@tanstack/react-router';
import type { Capabilities } from '@zensuite/contracts';

export type NavigationItem = {
  labelKey:
    | 'home'
    | 'myWork'
    | 'projects'
    | 'timesheet'
    | 'approvals'
    | 'reports'
    | 'people'
    | 'preferences'
    | 'timeSettings'
    | 'users'
    | 'auditLog';
  to: NonNullable<LinkProps['to']>;
  icon: LucideIcon;
  capability?: keyof Capabilities;
};

const workItems: NavigationItem[] = [
  { labelKey: 'home', to: '/', icon: House },
  { labelKey: 'myWork', to: '/my-work', icon: ListChecks },
  { labelKey: 'projects', to: '/projects', icon: FolderKanban },
  { labelKey: 'timesheet', to: '/timesheet', icon: Clock },
  {
    labelKey: 'approvals',
    to: '/approvals',
    icon: ClipboardCheck,
    capability: 'approveTimesheets',
  },
  { labelKey: 'reports', to: '/reports', icon: ChartColumn },
  { labelKey: 'people', to: '/people', icon: Users },
];

const settingsItems: NavigationItem[] = [
  { labelKey: 'preferences', to: '/settings/preferences', icon: SlidersHorizontal },
  {
    labelKey: 'timeSettings',
    to: '/settings/time',
    icon: CalendarClock,
    capability: 'manageTimeSettings',
  },
  { labelKey: 'users', to: '/settings/users', icon: UserCog, capability: 'manageUsers' },
  { labelKey: 'auditLog', to: '/settings/audit-log', icon: ScrollText, capability: 'viewAuditLog' },
];

export function navigationFor(capabilities: Capabilities) {
  const isVisible = ({ capability }: NavigationItem) => !capability || capabilities[capability];
  return { work: workItems.filter(isVisible), settings: settingsItems.filter(isVisible) };
}
