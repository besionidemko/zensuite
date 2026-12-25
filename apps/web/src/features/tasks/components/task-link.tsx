/** Opens a task in the panel over the current page. Its own address also opens in a new tab. */
import { Link } from '@tanstack/react-router';
import type { ComponentProps, ReactNode } from 'react';

type TaskLinkProps = Pick<
  ComponentProps<'a'>,
  'className' | 'draggable' | 'onClick' | 'style' | 'tabIndex' | 'title'
> & {
  taskKey: string;
  children?: ReactNode;
};

export function TaskLink({ taskKey, children, ...linkProps }: TaskLinkProps) {
  return (
    <Link
      to="."
      search={(search) => ({ ...search, task: taskKey })}
      // The list behind the panel stays where it is.
      resetScroll={false}
      preload={false}
      {...linkProps}
    >
      {children}
    </Link>
  );
}
