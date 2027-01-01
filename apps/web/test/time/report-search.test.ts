/** Tests which report an address stands for. */
import { describe, expect, it } from 'vitest';
import {
  isPossiblePeriod,
  periodsAt,
  toReportQuery,
} from '../../src/features/reports/report-search.ts';

describe('the report of an address', () => {
  it('is, without anything chosen, the time of this month by person', () => {
    expect(toReportQuery({}, '2026-03-17')).toEqual({
      ...{ kind: 'time', groupBy: 'person', from: '2026-03-01', to: '2026-03-17' },
    });
  });

  it('holds only the filters that were chosen', () => {
    const search = { person: 'some-id', personName: 'Ana', project: 'ZEN', to: '2026-03-10' };
    expect(toReportQuery(search, '2026-03-17')).toEqual({
      ...{ kind: 'time', groupBy: 'person', from: '2026-03-01', to: '2026-03-10' },
      ...{ personId: 'some-id', projectKey: 'ZEN' },
    });
  });
});

it('offers whole earlier periods, and current ones until today', () => {
  expect(periodsAt('2026-01-06', '2026-01-03')).toEqual({
    this_week: { from: '2026-01-03', to: '2026-01-06' },
    last_week: { from: '2025-12-27', to: '2026-01-02' },
    this_month: { from: '2026-01-01', to: '2026-01-06' },
    last_month: { from: '2025-12-01', to: '2025-12-31' },
  });
});

it.each([
  ['2026-03-01', '2026-03-01', true],
  ['2026-03-02', '2026-03-01', false],
  ['2024-01-01', '2024-12-31', true],
  ['2024-01-01', '2025-01-01', false],
])('knows whether %s to %s is possible: %s', (from, to, isPossible) => {
  expect(isPossiblePeriod({ from, to })).toBe(isPossible);
});
