/** Look of values that are changed in place: plain text until the pointer is over them. */
import clsx from 'clsx';

/** A value that opens something to change it. */
export const inlineTriggerClasses =
  'flex h-8 max-w-full min-w-8 items-center gap-2 rounded-md px-2 text-left transition-colors hover:bg-surface-hover pointer-coarse:h-control';

/** A field that people type into directly. */
export function inlineFieldClasses(className?: string) {
  return clsx(
    'h-8 w-full rounded-md border border-transparent bg-transparent px-1.75 text-ink transition-colors',
    'placeholder:text-ink-muted hover:bg-surface-hover aria-invalid:border-danger',
    'pointer-coarse:h-control pointer-coarse:text-lg',
    className,
  );
}
