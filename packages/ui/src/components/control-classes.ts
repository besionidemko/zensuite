/** Shared look of text inputs and selects. */
import clsx from 'clsx';

export function controlClasses(className?: string) {
  return clsx(
    'h-control w-full rounded-md border border-line-control bg-surface-raised px-3 text-ink transition-colors',
    'placeholder:text-ink-muted hover:border-ink-muted aria-invalid:border-danger',
    'disabled:opacity-50 pointer-coarse:text-lg',
    className,
  );
}
