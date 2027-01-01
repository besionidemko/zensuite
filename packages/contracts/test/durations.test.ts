/** Tests the ways people write durations. */
import { describe, expect, it } from 'vitest';
import { formatDuration, parseDuration } from '../src/durations.ts';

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
    ['1:30', 90],
    ['0:05', 5],
  ])('reads "%s" as %i minutes', (text, minutes) => {
    expect(parseDuration(text)).toBe(minutes);
  });

  it.each(['soon', '30m 1h', '-2h', '2d', '1h 30', '1:75', ''])('refuses "%s"', (text) => {
    expect(parseDuration(text)).toBeUndefined();
  });
});

describe('formatDuration', () => {
  it.each([
    [90, '1h 30m'],
    [120, '2h'],
    [45, '45m'],
    [0, '0h'],
  ])('writes %i minutes as "%s"', (minutes, text) => {
    expect(formatDuration(minutes)).toBe(text);
    expect(parseDuration(text)).toBe(minutes);
  });

  it('writes less than nothing with a minus sign', () => {
    expect(formatDuration(-90)).toBe('−1h 30m');
  });
});
