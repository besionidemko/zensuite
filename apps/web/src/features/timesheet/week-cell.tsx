/** One cell of the week that can be filled like in a spreadsheet, with the arrow keys and Enter. */
import clsx from 'clsx';
import { useState, type FocusEvent, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDuration, MAXIMUM_MINUTES_PER_DAY, parseDuration } from '@zensuite/contracts';

type WeekCellProps = {
  label: string;
  minutes: number;
  row: number;
  column: number;
  isDisabled: boolean;
  onChange: (minutes: number) => void;
};

/** An empty cell means no time. Nothing when the text is not a duration of at most a day. */
function readMinutes(text: string) {
  if (text.trim() === '') return 0;
  const minutes = parseDuration(text);
  return minutes !== undefined && minutes <= MAXIMUM_MINUTES_PER_DAY ? minutes : undefined;
}

const steps: Partial<Record<string, readonly [rows: number, columns: number]>> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  Enter: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

function focusCell(from: HTMLElement, row: number, column: number) {
  const name = `${String(row)}:${String(column)}`;
  const cell = from.closest('table')?.querySelector<HTMLInputElement>(`[data-cell="${name}"]`);
  if (!cell || cell.disabled) return false;
  cell.focus();
  return true;
}

export function WeekCell({ label, minutes, row, column, isDisabled, onChange }: WeekCellProps) {
  const { t } = useTranslation();
  // Nothing while the cell is only selected and not being written in.
  const [draft, setDraft] = useState<string>();
  const isRefused = draft !== undefined && readMinutes(draft) === undefined;

  function save() {
    if (draft === undefined) return;
    const next = readMinutes(draft);
    if (next === undefined) return;
    setDraft(undefined);
    if (next !== minutes) onChange(next);
  }

  function handleKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape' && draft !== undefined) {
      event.preventDefault();
      setDraft(undefined);
      return;
    }
    const step = steps[event.key];
    // While someone writes, the arrows to the sides belong to the text.
    const isInText = draft !== undefined && step?.[0] === 0;
    if (!step || isInText || isRefused) return;
    event.preventDefault();
    const hasMoved = focusCell(event.currentTarget, row + step[0], column + step[1]);
    // Leaving the cell saves it. At the edge nothing leaves, so it is saved here.
    if (!hasMoved) save();
  }

  return (
    <input
      type="text"
      autoComplete="off"
      data-cell={`${String(row)}:${String(column)}`}
      aria-label={label}
      aria-invalid={isRefused || undefined}
      title={isRefused ? t('time.durationWrong') : undefined}
      disabled={isDisabled}
      value={draft ?? (minutes > 0 ? formatDuration(minutes) : '')}
      onChange={(event) => setDraft(event.target.value)}
      onFocus={(event: FocusEvent<HTMLInputElement>) => event.target.select()}
      onBlur={save}
      onKeyDown={handleKey}
      className={clsx(
        // Never narrower than the longest time, such as 23h 59m.
        'h-control w-full min-w-19 rounded-sm border border-line bg-transparent px-1.5 text-right tabular-nums transition-colors',
        'hover:border-line-control focus:border-line-control focus:bg-surface-raised disabled:pointer-events-none disabled:border-transparent',
        'aria-invalid:border-danger aria-invalid:text-danger-ink pointer-coarse:min-w-22 pointer-coarse:border-line-control pointer-coarse:text-lg',
      )}
    />
  );
}
