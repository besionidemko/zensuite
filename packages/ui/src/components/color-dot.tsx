/** Small dot in a color people chose for a project or label. Decorative: a name stands beside it. */
import clsx from 'clsx';

const colorClasses = {
  gray: 'bg-name-gray',
  red: 'bg-name-red',
  orange: 'bg-name-orange',
  yellow: 'bg-name-yellow',
  green: 'bg-name-green',
  teal: 'bg-name-teal',
  blue: 'bg-name-blue',
  purple: 'bg-name-purple',
};
export type DotColor = keyof typeof colorClasses;

export function ColorDot({ color, className }: { color: DotColor; className?: string }) {
  return (
    <span
      aria-hidden
      className={clsx(
        'inline-block size-2.5 shrink-0 rounded-full',
        colorClasses[color],
        className,
      )}
    />
  );
}
