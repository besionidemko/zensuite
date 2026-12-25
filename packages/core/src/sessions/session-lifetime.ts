/** How long a session lasts, and how often its last use is written down. */
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

export const SESSION_LIFETIME = 30 * DAY;
export const SESSION_IDLE_LIMIT = 7 * DAY;

/** Writing the last use on every request would turn each read into a write. */
export const LAST_SEEN_PRECISION = 5 * MINUTE;

/** A session last used before this moment has expired through inactivity. */
export function idleCutoff(now: Date) {
  return new Date(now.getTime() - SESSION_IDLE_LIMIT);
}
