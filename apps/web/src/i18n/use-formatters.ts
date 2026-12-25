/** Formats dates in the person's own language and time zone. */
import { useMemo } from 'react';
import { useCurrentUser } from '../api/current-user.ts';
import { createFormatters } from './create-formatters.ts';

export function useFormatters() {
  const { locale, timeZone } = useCurrentUser().preferences;
  return useMemo(() => createFormatters(locale, timeZone), [locale, timeZone]);
}
