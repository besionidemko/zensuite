/** Heading of a part of an open task, with that part's action. */
import type { ReactNode } from 'react';

type SectionTitleProps = { title: string; detail?: ReactNode; action?: ReactNode };

export function SectionTitle({ title, detail, action }: SectionTitleProps) {
  return (
    <div className="flex min-h-control items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 font-semibold">
        {title}
        {detail !== undefined && (
          <span className="text-sm font-normal text-ink-muted tabular-nums">{detail}</span>
        )}
      </h2>
      {action}
    </div>
  );
}
