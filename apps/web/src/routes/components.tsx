/** Component gallery for developers. Production builds answer "not found" and omit its code. */
import { createFileRoute, notFound } from '@tanstack/react-router';
import { lazy } from 'react';

const ComponentGallery = import.meta.env.DEV
  ? lazy(async () => ({ default: (await import('@zensuite/ui/gallery')).ComponentGallery }))
  : () => null;

export const Route = createFileRoute('/components')({
  beforeLoad: () => {
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- TanStack Router signals "not found" by throwing
    if (!import.meta.env.DEV) throw notFound();
  },
  component: () => <ComponentGallery />,
});
