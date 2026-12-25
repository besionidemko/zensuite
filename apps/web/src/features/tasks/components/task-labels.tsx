/** Labels of a task: as many as fit, and how many more there are. */
import type { Label } from '@zensuite/contracts';
import { ColorDot } from '@zensuite/ui';

type TaskLabelsProps = { labels: Label[]; maximum?: number };

export function TaskLabels({ labels, maximum = labels.length }: TaskLabelsProps) {
  const hidden = labels.slice(maximum);
  return (
    <>
      {labels.slice(0, maximum).map((label) => (
        <span
          key={label.id}
          className="inline-flex max-w-32 items-center gap-1.5 rounded-sm border border-line px-1.5 py-0.5 text-xs text-ink-muted"
        >
          <ColorDot color={label.color} className="size-2" />
          <span className="truncate">{label.name}</span>
        </span>
      ))}
      {hidden.length > 0 && (
        <span className="text-xs text-ink-muted" title={hidden.map(({ name }) => name).join(', ')}>
          +{hidden.length}
        </span>
      )}
    </>
  );
}
