/** A date in words that opens the browser's date picker when clicked. */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { inlineTriggerClasses } from './inline-classes.ts';
import { ValueField } from './value-field.tsx';

type DateFieldProps = {
  label: string;
  /** Written as 2026-12-31. */
  date: string | null;
  /** The date in words, or what to say when there is none. */
  text: string;
  isOverdue?: boolean;
  canEdit: boolean;
  onChange: (date: string | null) => void;
};

/** Leaving with the keyboard gives the focus back to the button. */
type Mode = 'reading' | 'editing' | 'returning';

function openPicker(input: HTMLInputElement | null) {
  if (!input) return;
  input.focus();
  // Not every browser may open it from here; the field works without it.
  try {
    input.showPicker();
  } catch {
    input.select();
  }
}

export function DateField({ label, date, text, isOverdue, canEdit, onChange }: DateFieldProps) {
  const { t } = useTranslation();
  const [mode, setMode] = useState<Mode>('reading');
  const color = isOverdue ? 'font-medium text-danger-ink' : date ? '' : 'text-ink-muted';

  if (!canEdit) return <span className={`px-2 ${color}`}>{text}</span>;
  if (mode === 'editing') {
    return (
      <ValueField
        ref={openPicker}
        type="date"
        label={label}
        value={date ?? ''}
        onSave={(value) => onChange(value || null)}
        onLeave={(byKeyboard) => setMode(byKeyboard ? 'returning' : 'reading')}
        className="max-w-40"
      />
    );
  }
  return (
    <button
      type="button"
      autoFocus={mode === 'returning'}
      aria-label={t('tasks.fieldValue', { field: label, value: text })}
      onClick={() => setMode('editing')}
      className={`${inlineTriggerClasses} ${color}`}
    >
      {text}
    </button>
  );
}
