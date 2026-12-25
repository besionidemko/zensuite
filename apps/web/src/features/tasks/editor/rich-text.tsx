/** Shows formatted text written by a colleague. */
import clsx from 'clsx';

type RichTextProps = { html: string; className?: string };

export function RichText({ html, className }: RichTextProps) {
  return (
    <div
      className={clsx('rich-text', className)}
      // The server removes everything that could run code before it stores any text.
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
