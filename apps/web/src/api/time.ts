/** Loads the timer, weeks and approvals. Everything about recorded time shares one cache key. */
import { queryOptions } from '@tanstack/react-query';
import type { Approvals, Timesheet, TimerState } from '@zensuite/contracts';
import { fetchData } from './api-client.ts';

export const TIME_KEY = ['time'] as const;
export const WEEKS_KEY = [...TIME_KEY, 'weeks'] as const;

export const timerQuery = queryOptions({
  queryKey: [...TIME_KEY, 'timer'],
  queryFn: ({ signal }) => fetchData<TimerState>('/timer', { signal }),
});

/** Without a day, the week that is running now. */
export function ownWeekQuery(day?: string) {
  return queryOptions({
    queryKey: [...WEEKS_KEY, 'own', day ?? 'now'],
    queryFn: ({ signal }) => fetchData<Timesheet>('/timesheets/own', { query: { day }, signal }),
  });
}

export function personWeekQuery(personId: string, day: string) {
  return queryOptions({
    queryKey: [...WEEKS_KEY, personId, day],
    queryFn: ({ signal }) =>
      fetchData<Timesheet>(`/timesheets/people/${personId}/${day}`, { signal }),
  });
}

export const approvalsQuery = queryOptions({
  queryKey: ['approvals'],
  queryFn: ({ signal }) => fetchData<Approvals>('/approvals', { signal }),
});
