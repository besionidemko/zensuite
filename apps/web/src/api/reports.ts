/** Loads time reports and the files made from them. */
import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import type { ReportExport, ReportQuery, ReportTable } from '@zensuite/contracts';
import { fetchData } from './api-client.ts';

export const REPORTS_KEY = ['reports'] as const;

export function reportQuery(report: ReportQuery) {
  return queryOptions({
    queryKey: [...REPORTS_KEY, report],
    queryFn: ({ signal }) => fetchData<ReportTable>('/reports', { query: report, signal }),
    placeholderData: keepPreviousData,
  });
}

export const exportsQuery = queryOptions({
  queryKey: ['report-exports'],
  queryFn: ({ signal }) =>
    fetchData<{ items: ReportExport[] }>('/report-exports', { signal }).then(({ items }) => items),
});
