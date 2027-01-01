/** Tests who sees which time in reports, that numbers are right, and that exports match them. */
import { strFromU8, unzipSync } from 'fflate';
import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import type { ReportQuery } from '@zensuite/contracts';
import {
  clients,
  holidayCalendars,
  holidays,
  projectMembers,
  projects,
  reportExports,
  tasks,
  timeSettings,
} from '@zensuite/db';
import {
  buildReport,
  createReportExport,
  createTimeEntry,
  downloadReportExport,
  listNotifications,
  listReportExports,
  processWaitingExports,
  removeOldExports,
  type ActorContext,
} from '../src/index.ts';
import {
  company,
  connection,
  createMemoryStorage,
  goTo,
  prepareTimeTests,
  record,
  submitWeek,
} from './time-factory.ts';

prepareTimeTests();

const march = { from: '2026-03-01', to: '2026-03-31' };
const query = (values: Partial<ReportQuery> = {}): ReportQuery => ({
  ...{ kind: 'time', groupBy: 'person', ...march, projectKey: company.key },
  ...values,
});
const rowsOf = async (by: ActorContext, values: Partial<ReportQuery> = {}) =>
  (await buildReport(by, query(values))).rows;

describe('who sees which time', () => {
  it('follows the role table', async () => {
    const { manager, member, add, key } = company;
    const outsider = await add('Oda Outsider');
    await connection.database.update(projects).set({ name: 'Shared' }).where(eq(projects.key, key));
    await record('2026-03-03', 60);
    await record('2026-03-03', 30, manager);
    const everything = [
      ['Mel Member', 60, 60, 0],
      ['Mona Manager', 30, 30, 0],
    ];
    expect(await rowsOf(member)).toEqual([everything[0]]);
    expect(await rowsOf(manager)).toEqual(everything);
    expect(await rowsOf(await add('Ada Admin', ['admin']))).toEqual(everything);
    expect(await rowsOf(await add('Hana Human', ['hr']))).toEqual(everything);
    expect(await rowsOf(await add('Otto Other', ['manager']))).toEqual([]);
    expect(await rowsOf(outsider)).toEqual([]);
    for (const kind of ['entries', 'estimates'] as const) {
      expect(await rowsOf(outsider, { kind })).toEqual([]);
    }
  });

  it('shows leads the time others spent on their project, but not their working hours', async () => {
    const other = await company.add('Otto Other', ['manager']);
    const { database } = connection;
    const isLead = eq(projectMembers.userId, company.manager.actor.userId);
    await database.update(projectMembers).set({ userId: other.actor.userId }).where(isLead);
    await record('2026-03-03', 60);
    expect(await rowsOf(other)).toEqual([['Mel Member', 60, 60, 0]]);
    const hours = await rowsOf(other, { kind: 'hours' });
    expect(hours.map(([name]) => name)).toEqual(['Otto Other']);
  });
});

describe('numbers', () => {
  it('groups by everything the report offers', async () => {
    const { member, key, task } = company;
    const { database } = connection;
    const [client] = await database
      .insert(clients)
      .values({ name: `Client ${key}` })
      .returning();
    await database
      .update(projects)
      .set({ clientId: client?.id ?? null })
      .where(eq(projects.key, key));
    await record('2026-02-27', 15);
    await record('2026-03-01', 30);
    await record('2026-03-02', 60);
    const wholeProject = { projectKey: key, taskKey: null, note: '', isBillable: false };
    await createTimeEntry(member, { ...wholeProject, day: '2026-03-02', minutes: 5 });

    const expected = {
      project: [[`Project ${key}`, 95, 90, 5]],
      client: [[`Client ${key}`, 95, 90, 5]],
      task_type: [
        ['task', 90, 90, 0],
        [null, 5, 0, 5],
      ],
      day: [
        ['2026-03-01', 30, 30, 0],
        ['2026-03-02', 65, 60, 5],
      ],
      week: [
        ['2026-02-23', 30, 30, 0],
        ['2026-03-02', 65, 60, 5],
      ],
      month: [['2026-03-01', 95, 90, 5]],
    } as const;
    for (const [groupBy, rows] of Object.entries(expected)) {
      expect(await rowsOf(member, { groupBy: groupBy as keyof typeof expected })).toEqual(rows);
    }
    expect(await rowsOf(member, { client: 'Nobody' })).toEqual([]);

    await database.update(tasks).set({ estimateMinutes: 100 }).where(eq(tasks.id, task.id));
    // The estimate covers the whole task, so the time from February counts too.
    expect(await rowsOf(member, { kind: 'estimates' })).toEqual([
      [task.key, 'Build it', `Project ${key}`, 100, 105, 5],
    ]);
  });

  it('compares expected and recorded hours up to today, and counts overtime by week', async () => {
    const { database } = connection;
    const [calendar] = await database
      .insert(holidayCalendars)
      .values({ name: company.key })
      .returning();
    const calendarId = calendar?.id ?? '';
    await database.insert(holidays).values({ calendarId, day: '2026-03-03', name: 'Off' });
    await database.update(timeSettings).set({ holidayCalendarId: calendarId });
    await submitWeek(company.member, 500);
    goTo('2026-03-10T10:00:00Z');
    await record('2026-03-09', 100);
    // Seven workdays until Tuesday. Five times 500 and the holiday are 580 above 40 hours.
    const [row] = await rowsOf(company.member, { kind: 'hours' });
    expect(row).toEqual(['Mel Member', 7 * 480, 480, 2600, 7 * 480 - 480 - 2600, 580]);
    await database.update(timeSettings).set({ holidayCalendarId: null });
  });

  it('keeps totals complete when not every row is shown', async () => {
    await submitWeek();
    const report = await buildReport(company.member, query({ kind: 'entries' }), 2);
    expect(report.rows).toHaveLength(2);
    expect(report).toMatchObject({ rowCount: 5, totals: [...Array<null>(7).fill(null), 2400] });
  });
});

/** Reads the numbers back out of an XLSX file. */
function readSheet(file: Uint8Array) {
  const sheet = strFromU8(unzipSync(file)['xl/worksheets/sheet1.xml'] ?? new Uint8Array());
  return [...sheet.matchAll(/<row>(.*?)<\/row>/g)].map(([, row = '']) =>
    [...row.matchAll(/<c(?: [^>]*)?(?:\/>|>(.*?)<\/c>)/g)].map(([, cell = '']) =>
      cell.replaceAll(/<[^>]+>/g, ''),
    ),
  );
}

describe('exports', () => {
  it('hold exactly the totals of the screen, in every format', async () => {
    const { member } = company;
    const { files, storage } = createMemoryStorage();
    await record('2026-03-02', 20);
    await record('2026-03-03', 125);
    await record('2026-03-04', 50);
    const report = query({ groupBy: 'day' });
    const screen = await buildReport(member, report);
    expect(screen.totals).toEqual([null, 195, 195, 0]);

    const { format, status, id } = await createReportExport(member, storage, {
      format: 'xlsx',
      report,
    });
    expect({ format, status }).toEqual({ format: 'xlsx', status: 'ready' });
    const [file = new Uint8Array()] = files.values();
    const total = readSheet(file).at(-1) ?? [];
    expect(total.slice(1).map((hours) => Math.round(Number(hours) * 60))).toEqual([195, 195, 0]);

    await createReportExport(member, storage, { format: 'csv', report });
    const csv = new TextDecoder().decode([...files.values()][1]);
    expect(csv.trim().split('\r\n')).toEqual([
      'Date,Recorded,Billable,Not billable',
      ...['2026-03-02,0:20,0:20,0:00', '2026-03-03,2:05,2:05,0:00', '2026-03-04,0:50,0:50,0:00'],
      'Total,3:15,3:15,0:00',
    ]);

    await createReportExport(member, storage, { format: 'pdf', report });
    const pdf = [...files.values()][2] ?? new Uint8Array();
    expect(new TextDecoder().decode(pdf.slice(0, 5))).toBe('%PDF-');

    const url = await downloadReportExport(member, storage, id);
    expect(url).toMatch(/zensuite-time-2026-03-01-2026-03-31\.xlsx$/);
    await expect(downloadReportExport(company.manager, storage, id)).rejects.toMatchObject({
      code: 'not_found',
    });
    expect(await listReportExports(member)).toHaveLength(3);
    expect(await listReportExports(company.manager)).toEqual([]);
  });

  it('made in the background keep the rights of the person and tell them', async () => {
    const { member, published } = company;
    const { database } = connection;
    const { files, storage } = createMemoryStorage();
    await record('2026-03-03', 60);
    await record('2026-03-03', 30, company.manager);
    const waiting = { userId: member.actor.userId, storageKey: `exports/${company.key}` };
    await database
      .insert(reportExports)
      .values({ ...waiting, format: 'csv', report: query({ kind: 'entries' }) });
    published.length = 0;
    const publish = (message: (typeof published)[number]) => void published.push(message);
    expect(await processWaitingExports({ database, storage, publish })).toBe(1);

    const csv = new TextDecoder().decode(files.get(waiting.storageKey));
    expect(csv).toContain('Mel Member');
    expect(csv).not.toContain('Mona Manager');
    expect(await listReportExports(member)).toMatchObject([{ status: 'ready' }]);
    expect((await listNotifications(member, { limit: 5 })).items).toMatchObject([
      { kind: 'export_ready', actor: null, task: null },
    ]);
    expect(published).toContainEqual({
      audience: { userId: member.actor.userId },
      event: { type: 'exports.changed' },
    });
    expect(await processWaitingExports({ database, storage, publish })).toBe(0);
  });

  it('are given up after three attempts, and removed after a week', async () => {
    const { member } = company;
    const { database } = connection;
    const { storage } = createMemoryStorage();
    const broken = { ...storage, save: () => Promise.reject(new Error('The disk is full.')) };
    const userId = member.actor.userId;
    await database.insert(reportExports).values({
      ...{ userId, storageKey: `exports/${company.key}`, format: 'csv', report: query() },
    });
    const work = { database, storage: broken, publish: () => undefined };
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      await expect(processWaitingExports(work)).rejects.toThrow('Some exports');
    }
    expect(await listReportExports(member)).toMatchObject([{ status: 'failed' }]);
    expect(await processWaitingExports(work)).toBe(0);
    goTo('2026-03-20T10:00:00Z');
    await removeOldExports(database, storage, new Date(Date.now() + 1000));
    expect(await database.$count(reportExports, eq(reportExports.userId, userId))).toBeLessThan(2);
  });
});
