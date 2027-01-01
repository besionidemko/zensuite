/** Calls every time endpoint directly in every role, and follows one week through the API. */
import { randomUUID } from 'node:crypto';
import type { InjectOptions } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  addDays,
  companyDayOf,
  weekStartOf,
  type ElevatedRole,
  type ReportExport,
  type ReportTable,
  type Timesheet,
  type TimeSettings,
} from '@zensuite/contracts';
import { projectMembers, projects, users } from '@zensuite/db';
import { eq } from 'drizzle-orm';
import { PUBLIC_ORIGIN, startTestServer, type TestServer } from './test-server.ts';

let app: TestServer;
beforeAll(async () => {
  app = await startTestServer();
});
afterAll(() => app.stop());

const today = companyDayOf(new Date());
const lastWeek = addDays(weekStartOf(today, 'monday'), -7);
const id = randomUUID();
const call = (method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', url: string, payload = {}) =>
  ({ method, url: `/api${url}`, ...(method !== 'GET' && { payload }) }) satisfies InjectOptions;

const period = `from=${lastWeek}&to=${today}`;
const settings = {
  weekStartsOn: 'monday',
  minutesByWeekday: [480, 480, 480, 480, 480, 0, 0],
  overtimeAfterMinutes: 2400,
  isBillableByDefault: true,
  submissionDueDays: 1,
  holidayCalendarId: null,
  fallbackApproverId: null,
};
const calendar = { name: 'Company', holidays: [{ day: today, name: 'Party' }] };
const cell = { projectKey: 'NONE', taskKey: null, day: today, minutes: 60, isBillable: true };

type Endpoint = [name: string, request: InjectOptions];

const personal: Endpoint[] = [
  ['read the timer', call('GET', '/timer')],
  ['discard the timer', call('DELETE', '/timer')],
  ['read the own week', call('GET', '/timesheets/own')],
  ['read a report', call('GET', `/reports?kind=hours&${period}`)],
  ['list exports', call('GET', '/report-exports')],
  [
    'export a report',
    call('POST', '/report-exports', {
      format: 'csv',
      report: { kind: 'entries', from: lastWeek, to: today },
    }),
  ],
];

/** Hidden, because the person asking has no such thing. */
const missing: Endpoint[] = [
  ['start a timer', call('POST', '/timer', { projectKey: 'NONE', taskKey: null })],
  ['change the timer', call('PATCH', '/timer', { note: 'Now' })],
  ['stop the timer', call('POST', '/timer/stop')],
  ['record time', call('POST', '/time-entries', cell)],
  ['change an entry', call('PATCH', `/time-entries/${id}`, { minutes: 5 })],
  ['delete an entry', call('DELETE', `/time-entries/${id}`)],
  ['fill a cell', call('PUT', '/timesheets/own/cell', cell)],
  ["read someone's week", call('GET', `/timesheets/people/${id}/${today}`)],
  [
    'approve a week',
    call('POST', '/approvals/timesheets/approve', { timesheets: [{ id, version: 1 }] }),
  ],
  [
    'reject a week',
    call('POST', `/approvals/timesheets/${id}/reject`, { version: 1, comment: 'No' }),
  ],
  [
    'decide a correction',
    call('POST', `/approvals/corrections/${id}/decide`, { decision: 'approve' }),
  ],
  ['download an export', call('GET', `/report-exports/${id}/content`)],
];

const listApprovals = call('GET', '/approvals');

const managingTime: Endpoint[] = [
  ['read the time settings', call('GET', '/time-settings')],
  ['list calendars', call('GET', '/time-settings/holiday-calendars')],
  ['create a calendar', call('POST', '/time-settings/holiday-calendars', calendar)],
  ['list working hours', call('GET', '/time-settings/schedules')],
];
/** For these the thing to change does not exist, which only the right roles find out. */
const managingMissing: Endpoint[] = [
  [
    'change a calendar',
    call('PUT', `/time-settings/holiday-calendars/${id}`, { ...calendar, version: 1 }),
  ],
  ['delete a calendar', call('DELETE', `/time-settings/holiday-calendars/${id}`)],
  [
    'change working hours',
    call('PUT', `/time-settings/schedules/${id}`, {
      minutesByWeekday: null,
      holidayCalendarId: null,
    }),
  ],
];
const saveSettings = call('PUT', '/time-settings', { ...settings, version: 999 });

const statusFor = async (roles: ElevatedRole[], request: InjectOptions) =>
  (await (await app.signInAs(roles)).request(request)).statusCode;

const every = [...personal, ...missing, ...managingTime, ...managingMissing];
it.each([
  ...every,
  ['save the time settings', saveSettings] as Endpoint,
  ['list approvals', listApprovals] as Endpoint,
])('%s requires a session', async (_name, request) => {
  const response = await app.server.inject({ ...request, headers: { origin: PUBLIC_ORIGIN } });
  expect(response.statusCode).toBe(401);
});

it.each(personal)('%s works for a Member', async (_name, request) => {
  expect(await statusFor([], request)).toBe(200);
});

it.each(missing)('%s finds nothing that is not there', async (_name, request) => {
  expect(await statusFor(['admin', 'hr', 'manager'], request)).toBe(404);
});

describe('list approvals', () => {
  it.each<[ElevatedRole[], number]>([
    [['manager'], 200],
    [['admin'], 403],
    [['hr'], 403],
    [[], 403],
  ])('as %j answers %i', async (roles, status) => {
    expect(await statusFor(roles, listApprovals)).toBe(status);
  });
});

const settingsChecks = [
  ...managingTime.map(([name, request]) => ({ name, request, status: 200 })),
  ...managingMissing.map(([name, request]) => ({ name, request, status: 404 })),
  { name: 'save the time settings', request: saveSettings, status: 409 },
];
describe.each(settingsChecks)('$name', ({ name, request, status }) => {
  it.each<ElevatedRole>(['admin', 'hr'])('reaches %s', async (role) => {
    // Names of calendars are unique, and both roles create one.
    const calendarOf = { ...calendar, name: `Calendar ${role}` };
    const isCreation = name === 'create a calendar';
    const sent = isCreation ? { ...request, payload: calendarOf } : request;
    expect(await statusFor([role], sent)).toBe(status);
  });
  it.each<ElevatedRole[][]>([[['manager']], [[]]])('is refused to %j', async (roles) => {
    expect(await statusFor(roles, request)).toBe(403);
  });
});

describe('values that make no sense', () => {
  it.each<Endpoint>([
    ['a day that does not exist', call('GET', '/timesheets/own?day=2026-02-30')],
    ['more than a day', call('POST', '/time-entries', { ...cell, minutes: 1441 })],
    ['a report about two years', call('GET', '/reports?kind=time&from=2024-01-01&to=2026-01-01')],
    ['a report that ends first', call('GET', '/reports?kind=time&from=2026-02-01&to=2026-01-01')],
    ['an unknown format', call('POST', '/report-exports', { format: 'exe', report: {} })],
  ])('%s is refused', async (_name, request) => {
    expect(await statusFor([], request)).toBe(400);
  });
});

describe('one week', () => {
  it('goes from recorded over submitted and approved to exported', async () => {
    const { database } = app;
    const manager = await app.signInAs(['manager']);
    const member = await app.signInAs();
    const stranger = await app.signInAs(['manager', 'hr', 'admin']);
    await database
      .update(users)
      .set({ managerId: manager.person.id })
      .where(eq(users.id, member.person.id));
    const key = `W${randomUUID().slice(0, 7).toUpperCase()}`;
    await manager.request(call('POST', '/projects', { key, name: 'Week' }));
    const [project] = await database.select().from(projects).where(eq(projects.key, key));
    await database
      .insert(projectMembers)
      .values({ projectId: project?.id ?? '', userId: member.person.id, role: 'contributor' });

    const work = { projectKey: key, taskKey: null };
    const recorded = await member.request(
      call('PUT', '/timesheets/own/cell', { ...cell, ...work, day: lastWeek, minutes: 95 }),
    );
    const { version } = recorded.json<Timesheet>();
    const submit = { weekStart: lastWeek, version };
    const submitted = await member.request(call('POST', '/timesheets/own/submit', submit));
    const week = submitted.json<Timesheet>();
    expect(week).toMatchObject({ status: 'submitted', balance: { recorded: 95 } });

    const url = `/timesheets/people/${member.person.id}/${lastWeek}`;
    expect((await stranger.request(call('GET', url))).statusCode).toBe(404);
    expect((await manager.request(call('GET', url))).json()).toMatchObject({ id: week.id });

    const timesheets = [{ id: week.id, version: week.version }];
    const approve = call('POST', '/approvals/timesheets/approve', { timesheets });
    expect((await stranger.request(approve)).statusCode).not.toBe(200);
    const approved = await manager.request(approve);
    expect(approved.json()).toEqual({ approvedIds: [week.id], skippedIds: [] });

    const locked = await member.request(
      call('POST', '/time-entries', { ...work, day: lastWeek, minutes: 5 }),
    );
    expect(locked.statusCode).toBe(409);
    expect(locked.json()).toMatchObject({ error: { code: 'timesheet_locked' } });

    const report = { kind: 'time', groupBy: 'project', from: lastWeek, to: today };
    const table = await member.request(
      call('GET', `/reports?${new URLSearchParams(report).toString()}`),
    );
    expect(table.json<ReportTable>().totals).toEqual([null, 95, 95, 0]);
    const made = await member.request(call('POST', '/report-exports', { format: 'pdf', report }));
    const { id: exportId, status } = made.json<ReportExport>();
    expect(status).toBe('ready');
    const download = await member.request(call('GET', `/report-exports/${exportId}/content`));
    expect(download.statusCode).toBe(302);
    const taken = await manager.request(call('GET', `/report-exports/${exportId}/content`));
    expect(taken.statusCode).toBe(404);
  });

  it('follows the rules HR saves', async () => {
    const hr = await app.signInAs(['hr']);
    const before = (await hr.request(call('GET', '/time-settings'))).json<TimeSettings>();
    const change = {
      ...settings,
      minutesByWeekday: [0, 0, 0, 0, 0, 0, 0],
      version: before.version,
    };
    const saved = await hr.request(call('PUT', '/time-settings', change));
    expect(saved.json()).toMatchObject({ version: before.version + 1 });
    const week = await hr.request(call('GET', '/timesheets/own'));
    expect(week.json<Timesheet>().balance.expected).toBe(0);
  });
});
