/** Date and list formatting for one language and time zone. */
import type { Locale } from '@zensuite/contracts';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const RELATIVE_LIMIT = 7 * DAY;

export function createFormatters(locale: Locale, timeZone: string) {
  const dateTime = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone,
  });
  const time = new Intl.DateTimeFormat(locale, { timeStyle: 'short', timeZone });
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone });
  // Plan dates have no time, so they are the same day everywhere.
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });
  const shortDay = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
  const month = new Intl.DateTimeFormat(locale, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' });
  const longDay = new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: 'UTC' });
  const number = new Intl.NumberFormat(locale);
  const localParts = new Intl.DateTimeFormat('en-CA', { dateStyle: 'short', timeZone });
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const list = new Intl.ListFormat(locale, { type: 'conjunction' });

  return {
    dateTime: (instant: string) => dateTime.format(new Date(instant)),
    time: (instant: string) => time.format(new Date(instant)),
    /** For plan dates, written as `2026-03-31`. */
    day: (planDate: string) => day.format(new Date(planDate)),
    shortDay: (planDate: string) => shortDay.format(new Date(planDate)),
    longDay: (planDate: string) => longDay.format(new Date(planDate)),
    month: (planDate: string) => month.format(new Date(planDate)),
    weekday: (planDate: string) => weekday.format(new Date(planDate)),
    /** Today's plan date where the person is. */
    today: (now = new Date()) => localParts.format(now),
    number: (value: number) => number.format(value),
    list: (items: string[]) => list.format(items),
    /** "5 minutes ago" for the last week, then a plain date. */
    timeAgo: (instant: string, now = new Date()) => {
      const elapsed = now.getTime() - new Date(instant).getTime();
      if (elapsed >= RELATIVE_LIMIT) return date.format(new Date(instant));
      if (elapsed >= DAY) return relative.format(-Math.floor(elapsed / DAY), 'day');
      if (elapsed >= HOUR) return relative.format(-Math.floor(elapsed / HOUR), 'hour');
      return relative.format(-Math.max(0, Math.floor(elapsed / MINUTE)), 'minute');
    },
  };
}
