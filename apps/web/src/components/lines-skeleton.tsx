/** Placeholder for a list of one-line entries. */
import { Skeleton } from '@zensuite/ui';

const DEFAULT_LINES = 6;

export function LinesSkeleton({ lines = DEFAULT_LINES }: { lines?: number }) {
  return (
    <div aria-busy>
      {Array.from({ length: lines }, (_, line) => (
        <div key={line} className="flex h-row items-center gap-3 border-b border-line px-2">
          <Skeleton className="size-4" />
          <Skeleton className="h-3.5 w-3/5" />
        </div>
      ))}
    </div>
  );
}
