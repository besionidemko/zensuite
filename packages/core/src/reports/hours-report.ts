/** Expected next to recorded hours for each person, with what is missing and overtime. */
import { and, between, eq, inArray, sql } from 'drizzle-orm';
import {
  companyDayOf,
  daysFrom,
  weekEndOf,
  weekStartOf,
  type ReportColumn,
  type ReportQuery,
  type WeekStart,
} from '@zensuite/contracts';
import { timeEntries, users, type Database } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { balanceOf } from '../time/hours-balance.ts';
import { loadSchedules, loadTimeSettings, type Schedules } from '../time/schedules.ts';
import { toReportTable, type ReportRow } from './report-table.ts';
import { findVisiblePeople } from './report-scope.ts';

const columns: ReportColumn[] = [
  { name: 'person', type: 'text' },
  { name: 'expected', type: 'duration' },
  { name: 'holidays', type: 'duration' },
  { name: 'recorded', type: 'duration' },
  { name: 'missing', type: 'duration' },
  { name: 'overtime', type: 'duration' },
];

type Period = { first: string; last: string };
type ReportedPerson = { id: string; fullName: string; createdAt: Date };

async function loadPeople(context: ActorContext, { personId }: ReportQuery) {
  const visible = await findVisiblePeople(context);
  return context.database
    .select({ id: users.id, fullName: users.fullName, createdAt: users.createdAt })
    .from(users)
    .where(
      and(
        eq(users.status, 'active'),
        visible ? inArray(users.id, visible) : undefined,
        personId ? eq(users.id, personId) : undefined,
      ),
    )
    .orderBy(sql`${users.fullName} COLLATE "und-x-icu"`);
}

/** Adds up what a person recorded in any part of the period. */
async function loadMinutes(database: Database, personIds: string[], { first, last }: Period) {
  const rows = await database
    .select({
      userId: timeEntries.userId,
      day: timeEntries.day,
      minutes: sql<number>`sum(${timeEntries.minutes})::int`,
    })
    .from(timeEntries)
    .where(and(between(timeEntries.day, first, last), inArray(timeEntries.userId, personIds)))
    .groupBy(timeEntries.userId, timeEntries.day);
  const daysByPerson = Map.groupBy(rows, ({ userId }) => userId);
  return (personId: string, period: Period) =>
    (daysByPerson.get(personId) ?? []).reduce(
      (sum, { day, minutes }) => (day >= period.first && day <= period.last ? sum + minutes : sum),
      0,
    );
}

/** The weeks whose last day is inside the period. */
function weeksEndingIn({ first, last }: Period, weekStartsOn: WeekStart): Period[] {
  const starts = new Set(daysFrom(first, last).map((day) => weekStartOf(day, weekStartsOn)));
  return [...starts]
    .map((start) => ({ first: start, last: weekEndOf(start) }))
    .filter((week) => week.last <= last);
}

type Facts = {
  period: Period;
  weeks: Period[];
  schedules: Schedules;
  recordedIn: Awaited<ReturnType<typeof loadMinutes>>;
};

/** A week's overtime belongs to the period that holds its last day, so it never counts twice. */
function overtimeOf(personId: string, { weeks, schedules, recordedIn }: Facts) {
  const { overtimeAfterMinutes } = schedules.settings;
  return weeks.reduce((sum, week) => {
    const days = schedules.daysOf(personId, week);
    return sum + balanceOf(days, recordedIn(personId, week), overtimeAfterMinutes).overtime;
  }, 0);
}

function toRow({ id, fullName, createdAt }: ReportedPerson, facts: Facts): ReportRow {
  const { period, schedules, recordedIn } = facts;
  // Nothing was expected of someone before they had an account.
  const joined = companyDayOf(createdAt);
  const expectedFrom = joined > period.first ? joined : period.first;
  const days = schedules.daysOf(id, { first: expectedFrom, last: period.last });
  const recorded = recordedIn(id, period);
  const { expected, holidays, missing } = balanceOf(days, recorded, 0);
  return [fullName, expected, holidays, recorded, missing, overtimeOf(id, facts)];
}

/** Days that are still to come are left out, because nobody can have worked on them yet. */
export async function buildHoursReport(
  context: ActorContext,
  query: ReportQuery,
  shownRows?: number,
) {
  const { database } = context;
  const today = companyDayOf(new Date());
  const period = { first: query.from, last: query.to < today ? query.to : today };
  const people = await loadPeople(context, query);
  if (people.length === 0 || period.first > period.last) return toReportTable(columns, []);

  const personIds = people.map(({ id }) => id);
  const { weekStartsOn } = await loadTimeSettings(database);
  const wholeWeeks = { first: weekStartOf(period.first, weekStartsOn), last: period.last };
  const [schedules, recordedIn] = await Promise.all([
    loadSchedules(database, personIds, wholeWeeks),
    loadMinutes(database, personIds, wholeWeeks),
  ]);
  const weeks = weeksEndingIn(period, weekStartsOn);
  const facts = { period, weeks, schedules, recordedIn };
  return toReportTable(
    columns,
    people.map((person) => toRow(person, facts)),
    shownRows,
  );
}
