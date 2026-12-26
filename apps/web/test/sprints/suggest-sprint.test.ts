/** Proposes sprints that follow the ones before. */
import { expect, it } from 'vitest';
import type { SprintReference } from '@zensuite/contracts';
import { suggestSprint } from '../../src/features/sprints/suggest-sprint.ts';

const sprint = (name: string, startDate: string, endDate: string): SprintReference => ({
  ...{ id: name, name, status: 'planned', startDate, endDate },
});

it('starts a first sprint on the next workday, for two weeks', () => {
  expect(suggestSprint([], '2026-03-07')).toEqual({
    name: 'Sprint 1',
    goal: '',
    startDate: '2026-03-09',
    endDate: '2026-03-20',
  });
});

it('continues after the latest sprint with the same length and the next number', () => {
  const sprints = [
    sprint('Sprint 10', '2026-03-16', '2026-03-20'),
    sprint('Sprint 9', '2026-03-09', '2026-03-13'),
  ];
  expect(suggestSprint(sprints, '2026-03-10')).toEqual({
    name: 'Sprint 11',
    goal: '',
    startDate: '2026-03-23',
    endDate: '2026-03-27',
  });
});

it('starts today when the latest sprint is long over, and counts names without a number', () => {
  const sprints = [sprint('Spring cleaning', '2026-01-05', '2026-01-09')];
  expect(suggestSprint(sprints, '2026-03-10')).toMatchObject({
    name: 'Sprint 2',
    startDate: '2026-03-10',
  });
});
