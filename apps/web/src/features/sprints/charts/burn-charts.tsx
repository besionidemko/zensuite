/** Burndown and burnup of a sprint, with the same numbers as a table. */
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { SprintProgress } from '@zensuite/contracts';
import { useFormatters } from '../../../i18n/use-formatters.ts';
import type { WorkMeasure } from '../../tasks/views/view-search.ts';
import { hoursText } from '../measures.ts';
import { BurnChart } from './burn-chart.tsx';
import { burnRowsOf } from './chart-rows.ts';
import { DataTable } from './data-table.tsx';

type BurnChartsProps = { progress: SprintProgress; measure: WorkMeasure };

export function BurnCharts({ progress, measure }: BurnChartsProps) {
  const { t } = useTranslation();
  const format = useFormatters();
  const rows = useMemo(() => burnRowsOf(progress, measure), [progress, measure]);
  const inWords = measure === 'minutes' ? hoursText : format.number;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-x-10 gap-y-8 lg:grid-cols-2">
        <BurnChart kind="burndown" rows={rows} measure={measure} />
        <BurnChart kind="burnup" rows={rows} measure={measure} />
      </div>
      <DataTable
        label={`${t('sprints.burndown')}, ${t('sprints.burnup')}`}
        headers={[
          t('sprints.day'),
          t('sprints.series.scope'),
          t('sprints.series.done'),
          t('sprints.series.remaining'),
        ]}
        rows={rows.flatMap(({ day, scope, done, remaining }) => {
          if (scope === undefined || done === undefined || remaining === undefined) return [];
          const name = day ? format.shortDay(day) : t('sprints.sprintStart');
          return [[name, inWords(scope), inWords(done), inWords(remaining)]];
        })}
      />
    </div>
  );
}
