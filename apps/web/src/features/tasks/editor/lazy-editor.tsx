/** Downloads the editor only when someone starts writing. */
import { lazy, Suspense } from 'react';
import { Skeleton } from '@zensuite/ui';
import type { RichTextEditorProps } from './rich-text-editor.tsx';

const RichTextEditor = lazy(async () => {
  const { RichTextEditor: Editor } = await import('./rich-text-editor.tsx');
  return { default: Editor };
});

export function LazyEditor(props: RichTextEditorProps) {
  return (
    <Suspense fallback={<Skeleton className="h-28" />}>
      <RichTextEditor {...props} />
    </Suspense>
  );
}
