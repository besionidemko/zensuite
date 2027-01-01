/** Reads and writes durations the way people say them, such as `1h 30m`. Free of Zod, for the web app. */
const MINUTES_PER_HOUR = 60;

const HOURS_AND_MINUTES = /^(?:(\d+(?:[.,]\d+)?)\s*h)?\s*(?:(\d+)\s*m)?$/i;
const PLAIN_HOURS = /^\d+(?:[.,]\d+)?$/;
const CLOCK = /^(\d+):([0-5]\d)$/;

const toNumber = (text: string | undefined) => Number((text ?? '0').replace(',', '.'));

/** Accepts `1h 30m`, `90m`, `1:30` and plain hours such as `1.5`. Returns nothing for other text. */
export function parseDuration(text: string): number | undefined {
  const trimmed = text.trim();
  if (trimmed === '') return undefined;
  if (PLAIN_HOURS.test(trimmed)) return Math.round(toNumber(trimmed) * MINUTES_PER_HOUR);
  const clock = CLOCK.exec(trimmed);
  if (clock) return Number(clock[1]) * MINUTES_PER_HOUR + Number(clock[2]);
  const match = HOURS_AND_MINUTES.exec(trimmed);
  if (!match) return undefined;
  return Math.round(toNumber(match[1]) * MINUTES_PER_HOUR) + toNumber(match[2]);
}

export function formatDuration(minutes: number): string {
  if (minutes < 0) return `−${formatDuration(-minutes)}`;
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest = minutes % MINUTES_PER_HOUR;
  if (hours === 0 && rest > 0) return `${String(rest)}m`;
  return rest === 0 ? `${String(hours)}h` : `${String(hours)}h ${String(rest)}m`;
}
