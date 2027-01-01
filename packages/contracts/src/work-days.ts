/** Calendar days as `YYYY-MM-DD` text, and the weeks they form. Free of Zod, for the web app. */
import { DAYS_PER_WEEK, type WeekStart } from './time-values.ts';

const DAY = 24 * 60 * 60 * 1000;

/** Sprints begin and end at the same moment for everyone, wherever they are. */
export const COMPANY_TIME_ZONE = 'Europe/Tirane';

const formatters = new Map<string, Intl.DateTimeFormat>();

/** The day it is at a moment, for someone in this time zone. */
export function dayIn(timeZone: string, moment: Date) {
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    formatters.set(timeZone, formatter);
  }
  return formatter.format(moment);
}

export const companyDayOf = (moment: Date) => dayIn(COMPANY_TIME_ZONE, moment);

/** Counted in UTC, so a change to or from daylight-saving time never adds or loses a day. */
export function addDays(day: string, count: number) {
  return new Date(Date.parse(day) + count * DAY).toISOString().slice(0, 10);
}

export function daysFrom(first: string, last: string): string[] {
  const days: string[] = [];
  for (let day = first; day <= last; day = addDays(day, 1)) days.push(day);
  return days;
}

/** Position in a week that starts on Monday, which is how working hours are stored. */
export const weekdayOf = (day: string) =>
  (new Date(day).getUTCDay() + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK;

const FIRST_WEEKEND_DAY = 5;
export const isWorkday = (day: string) => weekdayOf(day) < FIRST_WEEKEND_DAY;

const firstWeekday: Record<WeekStart, number> = { monday: 0, saturday: 5, sunday: 6 };

/** The first day of the week that holds this day. */
export function weekStartOf(day: string, weekStartsOn: WeekStart) {
  const position = (weekdayOf(day) - firstWeekday[weekStartsOn] + DAYS_PER_WEEK) % DAYS_PER_WEEK;
  return addDays(day, -position);
}

export const weekEndOf = (weekStart: string) => addDays(weekStart, DAYS_PER_WEEK - 1);
