/** One-line and multi-line text fields. */
import clsx from 'clsx';
import type { ComponentProps } from 'react';
import { boxClasses, controlClasses } from './control-classes.ts';

export function TextInput({ className, ...inputProps }: ComponentProps<'input'>) {
  return <input type="text" {...inputProps} className={controlClasses(className)} />;
}

export function TextArea({ className, ...areaProps }: ComponentProps<'textarea'>) {
  return (
    <textarea rows={3} {...areaProps} className={boxClasses(clsx('resize-y py-2', className))} />
  );
}
