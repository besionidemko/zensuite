/** Formats dates in the person's own language and time zone. */
import { useCurrentUser } from '../api/current-user.ts';
import { createFormatters } from './create-formatters.ts';

/** Making formatters takes a millisecond or more, too much to repeat for every card on a board. */
const formattersInUse = new Map<string, ReturnType<typeof createFormatters>>();

export function useFormatters() {
  const { locale, timeZone } = useCurrentUser().preferences;
  const key = `${locale} ${timeZone}`;
  const formatters = formattersInUse.get(key) ?? createFormatters(locale, timeZone);
  formattersInUse.set(key, formatters);
  return formatters;
}
