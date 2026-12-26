/** Bar that shows how much of something is used or done. The numbers always stand next to it. */
import clsx from 'clsx';

type MeterProps = {
  label: string;
  value: number;
  maximum: number;
  /** The value in words, such as “6h of 8h”. */
  valueText: string;
  className?: string;
};

export function Meter({ label, value, maximum, valueText, className }: MeterProps) {
  const isOver = value > maximum;
  const share = maximum > 0 ? Math.min(1, value / maximum) : Number(isOver);
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.max(maximum, 1)}
      aria-valuenow={Math.min(value, Math.max(maximum, 1))}
      aria-valuetext={valueText}
      className={clsx('h-1.5 overflow-hidden rounded-full bg-surface-skeleton', className)}
    >
      <div
        className={clsx('h-full rounded-full', isOver ? 'bg-danger' : 'bg-accent')}
        style={{ width: `${String(share * 100)}%` }}
      />
    </div>
  );
}
