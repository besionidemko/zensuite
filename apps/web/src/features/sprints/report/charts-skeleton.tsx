/** Holds the place of key numbers and charts while they load. */
import { Skeleton } from '@zensuite/ui';

export function ChartsSkeleton() {
  return (
    <div aria-busy className="flex flex-col gap-8">
      <Skeleton className="h-14 w-full max-w-lg" />
      <Skeleton className="h-72 w-full" />
    </div>
  );
}
