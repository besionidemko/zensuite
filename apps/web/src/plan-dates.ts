/** Arithmetic with plan dates, written as `2026-03-31`. They have no time and no time zone. */
const MILLISECONDS_PER_DAY = 86_400_000;
const DAYS_PER_WEEK = 7;
const ISO_DATE_LENGTH = 10;

const toDate = (planDate: string) => new Date(`${planDate}T00:00:00Z`);
const toPlanDate = (date: Date) => date.toISOString().slice(0, ISO_DATE_LENGTH);

export function addDays(planDate: string, days: number) {
  return toPlanDate(new Date(toDate(planDate).getTime() + days * MILLISECONDS_PER_DAY));
}

export function daysBetween(first: string, last: string) {
  return Math.round((toDate(last).getTime() - toDate(first).getTime()) / MILLISECONDS_PER_DAY);
}

export function startOfMonth(planDate: string) {
  return `${planDate.slice(0, 'yyyy-mm'.length)}-01`;
}

/** Counts from the first day of the month, so every result exists. */
export function addMonths(planDate: string, months: number) {
  const date = toDate(startOfMonth(planDate));
  date.setUTCMonth(date.getUTCMonth() + months);
  return toPlanDate(date);
}

export const endOfMonth = (planDate: string) => addDays(addMonths(planDate, 1), -1);

/** Weeks start on Monday. */
export function startOfWeek(planDate: string) {
  const daysSinceMonday = (toDate(planDate).getUTCDay() + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK;
  return addDays(planDate, -daysSinceMonday);
}

export function daysFrom(first: string, count: number) {
  return Array.from({ length: count }, (_, index) => addDays(first, index));
}
