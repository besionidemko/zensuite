/** A text of one paragraph, edited in place. Long texts wrap instead of being cut off. */
import clsx from 'clsx';
import { useInlineEdit } from '../../../use-inline-edit.ts';

type InlineTextProps = {
  label: string;
  text: string;
  maxLength: number;
  onSave: (text: string) => void;
  className?: string;
};

const onOneLine = (text: string) => text.replaceAll(/\s+/g, ' ').trim();

export function InlineText({ label, text, maxLength, onSave, className }: InlineTextProps) {
  const { fieldProps } = useInlineEdit({
    value: text,
    onSave: (draft) => {
      // Texts like these cannot be empty, so clearing one brings the old text back.
      const next = onOneLine(draft);
      if (next && next !== text) onSave(next);
    },
  });
  return (
    <textarea
      {...fieldProps}
      aria-label={label}
      rows={1}
      maxLength={maxLength}
      className={clsx(
        'field-sizing-content resize-none rounded-md bg-transparent px-2 transition-colors hover:bg-surface-hover',
        className,
      )}
    />
  );
}
