/** Committed next to completed work for each finished sprint. */
import { useTranslation } from 'react-i18next';
import { formatDuration, type CompletedSprint } from '@zensuite/contracts';
import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts';
import { useFormatters } from '../../../i18n/use-formatters.ts';
import type { WorkMeasure } from '../../tasks/views/view-search.ts';
import { describeWork } from '../measures.ts';
import {
  chartMargin,
  ChartFrame,
  chartStyle,
  ChartTooltip,
  inChartUnits,
  xAxisLook,
  yAxisLook,
} from './chart-parts.tsx';
import { DataTable } from './data-table.tsx';

const BAR_WIDTH = 24;
const BAR_GAP = 2;
const BAR_CORNERS: [number, number, number, number] = [4, 4, 0, 0];

type VelocityChartProps = {
  /** Newest first. */
  sprints: readonly CompletedSprint[];
  measure: WorkMeasure;
};

export function VelocityChart({ sprints, measure }: VelocityChartProps) {
  const { t } = useTranslation();
  const format = useFormatters();
  const inWords = measure === 'minutes' ? formatDuration : format.number;
  const committed = { label: t('sprints.series.committed'), look: 'context' } as const;
  const completed = { label: t('sprints.series.completed'), look: 'main' } as const;
  // Names can repeat, so bars are told apart by id.
  const bars = sprints.toReversed().map((sprint) => ({
    ...sprint,
    committedValue: inChartUnits(sprint.committed[measure], measure),
    completedValue: inChartUnits(sprint.completed[measure], measure),
  }));
  const nameOf = (id: unknown) => bars.find((bar) => bar.id === id)?.name ?? '';

  function renderTooltip(id: unknown) {
    const bar = bars.find((candidate) => candidate.id === id);
    if (!bar) return null;
    return (
      <ChartTooltip
        title={bar.name}
        entries={[
          { ...committed, value: describeWork(bar.committed, measure, t) },
          { ...completed, value: describeWork(bar.completed, measure, t) },
        ]}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <ChartFrame
        title={t('sprints.velocity')}
        description={t('sprints.velocityHelp')}
        series={[committed, completed]}
      >
        <BarChart
          responsive
          data={bars}
          style={chartStyle}
          margin={chartMargin}
          barGap={BAR_GAP}
          title={t('sprints.velocity')}
        >
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis dataKey="id" tickFormatter={nameOf} {...xAxisLook} />
          <YAxis {...yAxisLook} />
          <Tooltip
            isAnimationActive={false}
            cursor={{ fill: 'var(--surface-hover)' }}
            content={({ active, label }) => (active ? renderTooltip(label) : null)}
          />
          <Bar
            dataKey="committedValue"
            isAnimationActive={false}
            maxBarSize={BAR_WIDTH}
            radius={BAR_CORNERS}
            fill="var(--chart-context)"
          />
          <Bar
            dataKey="completedValue"
            isAnimationActive={false}
            maxBarSize={BAR_WIDTH}
            radius={BAR_CORNERS}
            fill="var(--chart-main)"
          />
        </BarChart>
      </ChartFrame>
      <DataTable
        label={t('sprints.velocity')}
        headers={[t('views.sprints'), committed.label, completed.label]}
        rows={sprints.map((sprint) => [
          sprint.name,
          inWords(sprint.committed[measure]),
          inWords(sprint.completed[measure]),
        ])}
      />
    </div>
  );
}
