/** Tests dates in the person's own time zone and the limits of relative times. */
import { describe, expect, it } from 'vitest';
import { createFormatters } from '../src/i18n/create-formatters.ts';

const now = new Date('2026-07-01T12:00:00Z');
const english = createFormatters('en', 'Europe/Tirane');

describe('createFormatters', () => {
  it.each([
    ['2026-07-01T12:00:30Z', 'this minute'],
    ['2026-07-01T11:59:31Z', 'this minute'],
    ['2026-07-01T11:55:00Z', '5 minutes ago'],
    ['2026-07-01T11:00:00Z', '1 hour ago'],
    ['2026-06-30T12:00:00Z', 'yesterday'],
    ['2026-06-24T12:00:01Z', '6 days ago'],
    ['2026-06-24T12:00:00Z', 'Jun 24, 2026'],
  ])('describes %s as "%s"', (instant, expected) => {
    expect(english.timeAgo(instant, now)).toBe(expected);
  });

  it('shows times in the chosen time zone, across the summer time change', () => {
    expect(english.dateTime('2026-01-15T23:30:00Z')).toContain('Jan 16, 2026');
    expect(english.dateTime('2026-01-15T11:30:00Z')).toMatch(/12:30/);
    expect(english.dateTime('2026-07-15T11:30:00Z')).toMatch(/1:30/);
  });

  it('writes Albanian when the person chose it', () => {
    const albanian = createFormatters('sq', 'Europe/Tirane');
    expect(albanian.timeAgo('2026-06-30T12:00:00Z', now)).toBe('dje');
    expect(albanian.list(['A', 'B'])).toBe('A dhe B');
  });
});
