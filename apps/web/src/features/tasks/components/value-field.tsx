/** Date or number that is typed in place and saved when the person leaves the field. */
import clsx from 'clsx';
import type { ComponentProps } from 'react';
import { useInlineEdit } from '../../../use-inline-edit.ts';
import { inlineFieldClasses } from './inline-classes.ts';

type ValueFieldProps = Pick<ComponentProps<'input'>, 'max' | 'min' | 'ref' | 'className'> & {
  label: string;
  type: 'date' | 'number';
  /** As the input writes it; empty when there is no value. */
  value: string;
  onSave: (value: string) => void;
  /** Called when the person leaves the field, whether or not something changed. */
  onLeave?: (byKeyboard: boolean) => void;
};

export function ValueField({
  label,
  value,
  onSave,
  onLeave,
  className,
  ...inputProps
}: ValueFieldProps) {
  const { fieldProps, isRefused } = useInlineEdit({ value, onSave });
  return (
    <input
      {...inputProps}
      {...fieldProps}
      aria-label={label}
      aria-invalid={isRefused || undefined}
      onBlur={(event) => {
        fieldProps.onBlur(event);
        // Without a next element, the field was left with Enter or Escape.
        onLeave?.(event.relatedTarget === null && document.hasFocus());
      }}
      className={inlineFieldClasses(clsx('tabular-nums user-invalid:border-danger', className))}
    />
  );
}
