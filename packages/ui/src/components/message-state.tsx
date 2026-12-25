/** Fills an area that has nothing to show: empty, failed, not found or not permitted. */
import type { ReactNode } from 'react';

type MessageStateProps = {
  title: string;
  description: string;
  /** The action that resolves the situation, when there is one. */
  action?: ReactNode;
  role?: 'alert' | 'status';
  /** Set when this is all there is on the page, so the page still has a heading. */
  isWholePage?: boolean;
};

export function MessageState({
  title,
  description,
  action,
  role = 'status',
  isWholePage = false,
}: MessageStateProps) {
  const Title = isWholePage ? 'h1' : 'p';
  return (
    <div role={role} className="flex flex-col items-center gap-3 px-4 py-16 text-center">
      <Title className="text-lg font-medium">{title}</Title>
      <p className="max-w-prose text-ink-muted">{description}</p>
      {action}
    </div>
  );
}
