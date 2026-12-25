/** Tests the ways people write estimates. */
import { describe, expect, it } from 'vitest';
import { formatDuration, parseDuration } from '../../src/features/tasks/detail/duration.ts';

describe('parseDuration', () => {
  it.each([
    ['2h', 120],
    ['90m', 90],
    ['1h 30m', 90],
    ['1H30M', 90],
    ['1.5h', 90],
    ['1,5', 90],
    ['2', 120],
    ['0', 0],
  ])('reads "%s" as %i minutes', (text, minutes) => {
    expect(parseDuration(text)).toBe(minutes);
  });

  it.each(['soon', '30m 1h', '-2h', '2d', '1h 30'])('refuses "%s"', (text) => {
    expect(parseDuration(text)).toBeUndefined();
  });
});

describe('formatDuration', () => {
  it.each([
    [90, '1h 30m'],
    [120, '2h'],
    [45, '45m'],
  ])('writes %i minutes as "%s"', (minutes, text) => {
    expect(formatDuration(minutes)).toBe(text);
    expect(parseDuration(text)).toBe(minutes);
  });
});
