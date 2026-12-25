/** Title and short description at the top of a page; also names the browser tab. */
import { useEffect } from 'react';

export function PageHeader({ title, description }: { title: string; description?: string }) {
  useEffect(() => {
    document.title = `${title} · ZenSuite`;
  }, [title]);

  return (
    <header className="flex flex-col gap-1 pb-5">
      <h1 className="text-xl font-semibold">{title}</h1>
      {description && <p className="max-w-prose text-ink-muted">{description}</p>}
    </header>
  );
}
