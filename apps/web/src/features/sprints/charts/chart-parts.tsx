/** The frame, legend and tooltip that every sprint chart shares. */
import clsx from 'clsx';
import type { ReactNode } from 'react';
import type { WorkMeasure } from '../../tasks/views/view-search.ts';

const MINUTES_PER_HOUR = 60;

/** The accent shows the subject, gray its context, and a dashed line what is only expected. */
type SeriesLook = 'main' | 'context' | 'expected';

/** Hours give round numbers on an axis; minutes do not. */
export const inChartUnits = (value: number, measure: WorkMeasure) =>
  measure === 'minutes' ? value / MINUTES_PER_HOUR : value;

export const chartStyle = { width: '100%', height: 240 };
export const chartMargin = { top: 8, right: 8, bottom: 0, left: 0 };
const axisText = { fill: 'var(--ink-muted)', fontSize: 12 };
const AXIS_WIDTH = 36;

/** Recharts reads these from its own components, so they are given as properties. */
export const xAxisLook = {
  tick: axisText,
  tickLine: false,
  axisLine: { stroke: 'var(--line)' },
};
export const yAxisLook = {
  width: AXIS_WIDTH,
  tick: axisText,
  tickLine: false,
  axisLine: false,
  allowDecimals: false,
};

function SeriesMark({ look }: { look: SeriesLook }) {
  return (
    <span
      aria-hidden
      className={clsx(
        'w-3.5 shrink-0 border-t-2',
        look === 'main' && 'border-chart-main',
        look === 'context' && 'border-chart-context',
        look === 'expected' && 'border-dashed border-ink-muted',
      )}
    />
  );
}

type ChartSeries = { label: string; look: SeriesLook };

type ChartFrameProps = {
  title: string;
  description: string;
  series: readonly ChartSeries[];
  children: ReactNode;
};

export function ChartFrame({ title, description, series, children }: ChartFrameProps) {
  return (
    <figure aria-label={title} className="flex min-w-0 flex-col gap-3">
      <figcaption>
        <h3 className="font-semibold">{title}</h3>
        <p className="text-sm text-ink-muted">{description}</p>
      </figcaption>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted">
        {series.map(({ label, look }) => (
          <li key={label} className="flex items-center gap-2">
            <SeriesMark look={look} />
            {label}
          </li>
        ))}
      </ul>
      {children}
    </figure>
  );
}

type ChartTooltipProps = {
  title: string;
  entries: readonly (ChartSeries & { value: string })[];
};

export function ChartTooltip({ title, entries }: ChartTooltipProps) {
  return (
    <div className="flex flex-col gap-1 rounded-md border border-line bg-surface-raised px-3 py-2 text-sm shadow-overlay">
      <p className="text-ink-muted">{title}</p>
      {entries.map(({ label, look, value }) => (
        <p key={label} className="flex items-center gap-2">
          <SeriesMark look={look} />
          <span className="font-semibold tabular-nums">{value}</span>
          <span className="text-ink-muted">{label}</span>
        </p>
      ))}
    </div>
  );
}
