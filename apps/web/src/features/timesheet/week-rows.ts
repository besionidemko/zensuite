/** Turns the entries of a week into the rows of its grid: one for each task or project. */
import type { RecordedWork, TimeEntry } from '@zensuite/contracts';

/** Billable and other time on the same task are two rows, so no total hides what it is made of. */
export type RowWork = RecordedWork & { isBillable: boolean };
export type CellChange = { row: RowWork; day: string; minutes: number };
export type WeekRow = RowWork & { key: string; minutes: ReadonlyMap<string, number> };

export const rowKeyOf = ({ project, task, isBillable }: RowWork) =>
  `${task?.key ?? project.key}:${isBillable ? 'billable' : 'other'}`;

const toRowWork = ({ project, task, isBillable }: RowWork): RowWork => ({
  project,
  task,
  isBillable,
});

export const cellKeyOf = ({ row, day }: CellChange) => `${rowKeyOf(row)}:${day}`;

/** `kept` are rows to show also while they hold no time. `changes` replace what was saved. */
export function buildRows(
  entries: readonly TimeEntry[],
  kept: readonly RowWork[] = [],
  changes: readonly CellChange[] = [],
): WeekRow[] {
  const rows = new Map<string, RowWork & { key: string; minutes: Map<string, number> }>();
  const rowOf = (work: RowWork) => {
    const key = rowKeyOf(work);
    const row = rows.get(key) ?? { ...toRowWork(work), key, minutes: new Map<string, number>() };
    rows.set(key, row);
    return row;
  };
  kept.forEach(rowOf);
  for (const entry of entries) {
    const { minutes } = rowOf(entry);
    minutes.set(entry.day, (minutes.get(entry.day) ?? 0) + entry.minutes);
  }
  for (const { row, day, minutes } of changes) rowOf(row).minutes.set(day, minutes);
  return [...rows.values()];
}

const sum = (values: Iterable<number>) => [...values].reduce((total, value) => total + value, 0);

export const totalOfRow = ({ minutes }: WeekRow) => sum(minutes.values());
export const totalOfDay = (rows: readonly WeekRow[], day: string) =>
  sum(rows.map(({ minutes }) => minutes.get(day) ?? 0));

/** Which day a phone shows first: today, or the first day of another week. */
export const dayToShow = (days: readonly { day: string }[], today: string) =>
  days.some(({ day }) => day === today) ? today : (days[0]?.day ?? today);
