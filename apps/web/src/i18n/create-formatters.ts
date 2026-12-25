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
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone });
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const list = new Intl.ListFormat(locale, { type: 'conjunction' });

  return {
    dateTime: (instant: string) => dateTime.format(new Date(instant)),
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
