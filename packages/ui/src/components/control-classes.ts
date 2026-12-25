/** Shared look of text inputs and selects. */
import clsx from 'clsx';

/** Without a height, for fields with several lines. */
export function boxClasses(className?: string) {
  return clsx(
    'w-full rounded-md border border-line-control bg-surface-raised px-3 text-ink transition-colors',
    'placeholder:text-ink-muted hover:border-ink-muted aria-invalid:border-danger',
    'disabled:opacity-50 pointer-coarse:text-lg',
    className,
  );
}

export const controlClasses = (className?: string) => boxClasses(clsx('h-control', className));
