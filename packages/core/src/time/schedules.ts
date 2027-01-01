/** What each person is expected to work on each day, with their own holidays. */
import { between, inArray } from 'drizzle-orm';
import { daysFrom, weekdayOf, type TimesheetDay } from '@zensuite/contracts';
import { holidays, timeSettings, workSchedules, type Database } from '@zensuite/db';

export type TimeSettingsRow = typeof timeSettings.$inferSelect;

export async function loadTimeSettings(database: Database): Promise<TimeSettingsRow> {
  const [settings] = await database.select().from(timeSettings);
  if (!settings) throw new Error('The time settings are missing. Run the migrations.');
  return settings;
}

type Period = { first: string; last: string };
export type Schedules = {
  settings: TimeSettingsRow;
  daysOf: (personId: string, period: Period) => TimesheetDay[];
};

/** Reports ask about the same days for everyone, and working out dates takes the most time. */
function rememberDays() {
  const known = new Map<string, { day: string; weekday: number }[]>();
  return ({ first, last }: Period) => {
    const key = `${first} ${last}`;
    const days =
      known.get(key) ?? daysFrom(first, last).map((day) => ({ day, weekday: weekdayOf(day) }));
    known.set(key, days);
    return days;
  };
}

/** `daysOf` answers for these people, inside this period. */
export async function loadSchedules(
  database: Database,
  personIds: string[],
  { first, last }: Period,
): Promise<Schedules> {
  const [settings, own, allHolidays] = await Promise.all([
    loadTimeSettings(database),
    database.select().from(workSchedules).where(inArray(workSchedules.userId, personIds)),
    database
      .select()
      .from(holidays)
      .where(between(holidays.day, first, last)),
  ]);
  const schedules = new Map(own.map((schedule) => [schedule.userId, schedule]));
  const holidayNames = new Map(
    allHolidays.map(({ calendarId, day, name }) => [`${calendarId} ${day}`, name]),
  );

  const datesIn = rememberDays();
  return {
    settings,
    daysOf: (personId, period) => {
      const schedule = schedules.get(personId);
      const minutes = schedule?.minutesByWeekday ?? settings.minutesByWeekday;
      const calendarId = schedule?.holidayCalendarId ?? settings.holidayCalendarId ?? '';
      return datesIn(period).map(({ day, weekday }) => ({
        day,
        expectedMinutes: minutes[weekday] ?? 0,
        holiday: holidayNames.get(`${calendarId} ${day}`) ?? null,
      }));
    },
  };
}
