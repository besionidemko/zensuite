/** Reads and writes estimates the way people say them, such as `1h 30m`. */
const MINUTES_PER_HOUR = 60;
const DURATION = /^(?:(\d+(?:[.,]\d+)?)\s*h)?\s*(?:(\d+)\s*m)?$/i;
const PLAIN_HOURS = /^\d+(?:[.,]\d+)?$/;

const toNumber = (text: string) => Number(text.replace(',', '.'));

export function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest = minutes % MINUTES_PER_HOUR;
  return [hours > 0 && `${String(hours)}h`, rest > 0 && `${String(rest)}m`]
    .filter(Boolean)
    .join(' ');
}

/** A number alone means hours. Nothing when the text is not a duration. */
export function parseDuration(text: string): number | undefined {
  const trimmed = text.trim();
  if (PLAIN_HOURS.test(trimmed)) return Math.round(toNumber(trimmed) * MINUTES_PER_HOUR);
  const [match, hours, minutes] = DURATION.exec(trimmed) ?? [];
  if (!match) return undefined;
  return Math.round(toNumber(hours ?? '0') * MINUTES_PER_HOUR) + Number(minutes ?? '0');
}
