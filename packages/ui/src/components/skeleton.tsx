/** Grey placeholder with the shape of the content that is loading. */
import clsx from 'clsx';

export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={clsx('block animate-breathe rounded-sm bg-surface-skeleton', className)}
    />
  );
}
