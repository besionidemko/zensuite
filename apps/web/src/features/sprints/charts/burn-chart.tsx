/** Lines over the days of a sprint: one filled subject and one line to compare it with. */
import { useTranslation } from 'react-i18next';
import { Area, CartesianGrid, ComposedChart, Line, Tooltip, XAxis, YAxis } from 'recharts';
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
import type { BurnRow } from './chart-rows.ts';

const LINE_WIDTH = 2;
const EXPECTED_LINE_WIDTH = 1.5;
const FILL_OPACITY = 0.1;

type BurnChartProps = {
  kind: 'burndown' | 'burnup';
  rows: readonly BurnRow[];
  measure: WorkMeasure;
};

export function BurnChart({ kind, rows, measure }: BurnChartProps) {
  const { t } = useTranslation();
  const format = useFormatters();
  const isBurndown = kind === 'burndown';
  const main = { key: isBurndown ? 'remaining' : 'done', look: 'main' } as const;
  const other = isBurndown
    ? ({ key: 'ideal', look: 'expected' } as const)
    : ({ key: 'scope', look: 'context' } as const);
  const series = [main, other].map((line) => ({
    ...line,
    label: t(`sprints.series.${line.key}`),
  }));

  const dayName = (day: string | null) => (day ? format.shortDay(day) : t('sprints.sprintStart'));
  const points = rows.map((row) => ({
    ...row,
    label: dayName(row.day),
    mainValue: row[main.key] === undefined ? undefined : inChartUnits(row[main.key] ?? 0, measure),
    otherValue:
      row[other.key] === undefined ? undefined : inChartUnits(row[other.key] ?? 0, measure),
  }));

  function renderTooltip(label: unknown) {
    const row = points.find((point) => point.label === label);
    if (!row) return null;
    const entries = series.flatMap(({ key, ...entry }) => {
      const value = row[key];
      if (value === undefined) return [];
      const rounded = Math.round(value);
      const amount = { points: rounded, minutes: rounded, tasks: rounded };
      return [{ ...entry, value: describeWork(amount, measure, t) }];
    });
    return <ChartTooltip title={row.label} entries={entries} />;
  }

  return (
    <ChartFrame title={t(`sprints.${kind}`)} description={t(`sprints.${kind}Help`)} series={series}>
      <ComposedChart
        responsive
        data={points}
        style={chartStyle}
        margin={chartMargin}
        title={t(`sprints.${kind}`)}
      >
        <CartesianGrid vertical={false} stroke="var(--line)" />
        <XAxis dataKey="label" {...xAxisLook} minTickGap={24} />
        <YAxis {...yAxisLook} />
        <Tooltip
          isAnimationActive={false}
          cursor={{ stroke: 'var(--line-control)' }}
          content={({ active, label }) => (active ? renderTooltip(label) : null)}
        />
        <Line
          dataKey="otherValue"
          isAnimationActive={false}
          dot={false}
          activeDot={false}
          stroke={isBurndown ? 'var(--ink-muted)' : 'var(--chart-context)'}
          strokeWidth={isBurndown ? EXPECTED_LINE_WIDTH : LINE_WIDTH}
          {...(isBurndown && { strokeDasharray: '4 4' })}
        />
        <Area
          dataKey="mainValue"
          isAnimationActive={false}
          dot={false}
          stroke="var(--chart-main)"
          strokeWidth={LINE_WIDTH}
          fill="var(--chart-main)"
          fillOpacity={FILL_OPACITY}
        />
      </ComposedChart>
    </ChartFrame>
  );
}
