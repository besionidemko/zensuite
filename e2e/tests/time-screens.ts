/** Screens about recorded time, approvals and reports. */
import { addDays } from '@zensuite/contracts';
import type { Screen } from './screen.ts';

/** The sample people have weeks in every state behind them. */
const daysAgo = (days: number) => addDays(new Date().toISOString().slice(0, 10), -days);
const reportOf = (kind: string) => `/reports?kind=${kind}&from=${daysAgo(28)}&to=${daysAgo(0)}`;

export const timeScreens: Screen[] = [
  { name: 'timesheet', path: '/timesheet', heading: 'Timesheet', as: 'colleague' },
  {
    name: 'timesheet-approved',
    path: `/timesheet?day=${daysAgo(21)}`,
    heading: 'Entries',
    as: 'colleague',
  },
  {
    name: 'timesheet-entry',
    path: '/timesheet',
    heading: 'Add entry',
    as: 'colleague',
    open: (page) => page.getByRole('button', { name: 'Add entry' }).click(),
  },
  {
    name: 'timesheet-submit',
    path: '/timesheet',
    heading: 'Submit the week',
    as: 'colleague',
    open: (page) => page.getByRole('button', { name: 'Submit week' }).click(),
  },
  {
    name: 'timer',
    path: '/my-work',
    as: 'colleague',
    open: async (page) => {
      await page.getByRole('button', { name: 'Timer, not running' }).click();
      await page.getByRole('button', { name: 'What are you working on?' }).click();
      await page.getByRole('option', { name: 'ZEN-' }).first().click();
      await page.getByRole('checkbox', { name: 'Billable' }).waitFor();
    },
  },
  { name: 'approvals', path: '/approvals', heading: 'Weeks', as: 'planner' },
  {
    name: 'approvals-week',
    path: '/approvals',
    heading: 'Entries',
    as: 'planner',
    open: (page) => page.getByRole('link', { name: 'Gent Bajrami' }).click(),
  },
  {
    name: 'approvals-no-access',
    path: '/approvals',
    heading: 'You do not have access to this page',
  },
  { name: 'report-time', path: reportOf('time'), heading: 'Reports', as: 'planner' },
  { name: 'report-estimates', path: reportOf('estimates'), heading: 'Reports', as: 'planner' },
  { name: 'report-hours', path: reportOf('hours'), heading: 'Reports', as: 'planner' },
  { name: 'report-entries', path: reportOf('entries'), heading: 'Reports', as: 'planner' },
  {
    name: 'report-empty',
    path: '/reports?from=2020-01-01&to=2020-01-31',
    heading: 'Reports',
    as: 'planner',
  },
  { name: 'time-settings', path: '/settings/time', heading: 'Holiday calendars' },
  {
    name: 'holiday-calendar',
    path: '/settings/time',
    heading: 'Edit Albania',
    open: (page) => page.getByRole('button', { name: 'Edit Albania' }).click(),
  },
  {
    name: 'working-hours',
    path: '/settings/time',
    heading: 'Working hours of Ana Prifti',
    open: async (page) => {
      await page.getByRole('button', { name: 'Change working hours of Ana Prifti' }).click();
      await page.getByRole('checkbox', { name: 'Own working hours' }).check();
    },
  },
];
