/** Column widths shared by the header and the rows of the task list. */
import clsx from 'clsx';

export function rowClasses(hasCheckbox: boolean) {
  return clsx(
    'grid items-center',
    hasCheckbox
      ? 'grid-cols-[2.5rem_minmax(0,1fr)_3rem] md:grid-cols-[2.5rem_minmax(12rem,1fr)_10rem_7rem_10rem_9rem_5rem]'
      : 'grid-cols-[minmax(0,1fr)_3rem] md:grid-cols-[minmax(12rem,1fr)_10rem_7rem_10rem_9rem_5rem]',
  );
}

/** Less important columns need more room than a phone has. */
export const cellClasses = 'hidden min-w-0 md:block';
