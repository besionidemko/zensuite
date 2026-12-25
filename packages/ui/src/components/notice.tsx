/** Message inside a page or dialog that stays until its cause is gone. */
import clsx from 'clsx';
import { CircleAlert, Info, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { iconSize } from '../icon-size.ts';

type NoticeTone = 'info' | 'warning' | 'danger';

const tones = {
  info: { icon: Info, classes: 'bg-surface-selected text-accent-ink' },
  warning: { icon: TriangleAlert, classes: 'bg-warning-soft text-warning-ink' },
  danger: { icon: CircleAlert, classes: 'bg-danger-soft text-danger-ink' },
} satisfies Record<NoticeTone, unknown>;

type NoticeProps = { tone?: NoticeTone; children: ReactNode };

export function Notice({ tone = 'info', children }: NoticeProps) {
  const { icon: Icon, classes } = tones[tone];
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={clsx('flex items-start gap-2 rounded-md px-3 py-2', classes)}
    >
      <Icon aria-hidden size={iconSize.small} className="mt-0.5 shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
