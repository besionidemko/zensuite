/** Title and short description at the top of a page; also names the browser tab. */
import { useEffect, type ReactNode } from 'react';

type PageHeaderProps = {
  title: string;
  description?: string;
  /** The page's main action, when it has one. */
  action?: ReactNode;
};

/** Names the browser tab after what is on screen. */
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · ZenSuite`;
  }, [title]);
}

export function PageHeader({ title, description, action }: PageHeaderProps) {
  usePageTitle(title);
  return (
    <header className="flex flex-wrap items-start justify-between gap-3 pb-5">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="text-xl font-semibold">{title}</h1>
        {description && <p className="max-w-prose text-ink-muted">{description}</p>}
      </div>
      {action}
    </header>
  );
}
