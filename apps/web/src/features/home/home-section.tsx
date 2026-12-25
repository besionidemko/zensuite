/** One list on the home page, with its own loading, error and empty state. */
import type { ReactNode } from 'react';
import { LinesSkeleton } from '../../components/lines-skeleton.tsx';
import { PageError } from '../../components/page-error.tsx';

type HomeSectionProps<Item> = {
  title: string;
  link?: ReactNode;
  items: Item[] | undefined;
  error: Error | null;
  onRetry: () => void;
  empty: ReactNode;
  children: (items: Item[]) => ReactNode;
};

export function HomeSection<Item>({
  title,
  link,
  items,
  error,
  onRetry,
  empty,
  children,
}: HomeSectionProps<Item>) {
  function renderItems() {
    if (error && !items) return <PageError error={error} reset={onRetry} />;
    if (!items) return <LinesSkeleton lines={3} />;
    if (items.length > 0) return children(items);
    return <div className="flex flex-col items-start gap-3 py-4 text-ink-muted">{empty}</div>;
  }
  return (
    <section>
      <header className="flex min-h-control items-center justify-between border-b border-line pb-1">
        <h2 className="font-semibold">{title}</h2>
        {link}
      </header>
      {renderItems()}
    </section>
  );
}
