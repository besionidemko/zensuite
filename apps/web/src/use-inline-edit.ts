/** Editing a value in place: Enter or leaving the field saves, Escape puts the old value back. */
import { useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';

type Field = HTMLInputElement | HTMLTextAreaElement;

type InlineEditOptions = {
  value: string;
  onSave: (text: string) => void;
  /** A text that is refused stays in the field, and Enter does not leave it. */
  accepts?: (text: string) => boolean;
};

export function useInlineEdit({ value, onSave, accepts = () => true }: InlineEditOptions) {
  // Nothing while the field is not being edited, so it follows changes made elsewhere.
  const [draft, setDraft] = useState<string>();
  const isCancelled = useRef(false);
  const isRefused = draft !== undefined && !accepts(draft);

  return {
    isRefused,
    fieldProps: {
      value: draft ?? value,
      onChange: ({ currentTarget }: { currentTarget: Field }) => setDraft(currentTarget.value),
      onBlur: ({ currentTarget }: FocusEvent<Field>) => {
        const wasCancelled = isCancelled.current;
        isCancelled.current = false;
        if (!wasCancelled && (isRefused || !currentTarget.validity.valid)) return;
        setDraft(undefined);
        if (!wasCancelled && draft !== undefined && draft !== value) onSave(draft);
      },
      onKeyDown: (event: KeyboardEvent<Field>) => {
        if (event.key !== 'Enter' && event.key !== 'Escape') return;
        event.preventDefault();
        if (event.key === 'Enter' && isRefused) return;
        isCancelled.current = event.key === 'Escape';
        event.currentTarget.blur();
      },
    },
  };
}
