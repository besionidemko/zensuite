/** Calendar days as `YYYY-MM-DD` text, and which of them people work. Free of Zod, for the web app. */
const DAY = 24 * 60 * 60 * 1000;
const SUNDAY = 0;
const SATURDAY = 6;

/** Days begin and end at the same moment for everyone, wherever they are. */
export const COMPANY_TIME_ZONE = 'Europe/Tirane';

export const MINUTES_PER_WORKDAY = 8 * 60;

const companyDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: COMPANY_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export const companyDayOf = (moment: Date) => companyDay.format(moment);

/** Counted in UTC, so a change to or from daylight-saving time never adds or loses a day. */
export function daysFrom(first: string, last: string): string[] {
  const days: string[] = [];
  for (let time = Date.parse(first); time <= Date.parse(last); time += DAY) {
    days.push(new Date(time).toISOString().slice(0, 10));
  }
  return days;
}

export function isWorkday(day: string) {
  const weekday = new Date(day).getUTCDay();
  return weekday !== SUNDAY && weekday !== SATURDAY;
}

export const countWorkdays = (first: string, last: string) =>
  daysFrom(first, last).filter(isWorkday).length;
