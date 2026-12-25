/** Choice from a list, using the browser's own control so it works well on phones. */
import clsx from 'clsx';
import { ChevronDown } from 'lucide-react';
import type { ComponentProps } from 'react';
import { iconSize } from '../icon-size.ts';
import { controlClasses } from './control-classes.ts';

export type SelectOption<Value extends string> = { value: Value; label: string };

type SelectProps<Value extends string> = Omit<
  ComponentProps<'select'>,
  'value' | 'onChange' | 'children'
> & {
  value: Value;
  options: readonly SelectOption<Value>[];
  onValueChange: (value: Value) => void;
};

export function Select<Value extends string>({
  value,
  options,
  onValueChange,
  className,
  ...selectProps
}: SelectProps<Value>) {
  return (
    <span className={clsx('relative inline-flex w-full', className)}>
      <select
        {...selectProps}
        value={value}
        onChange={(event) => {
          const chosen = options.find((option) => option.value === event.target.value);
          if (chosen) onValueChange(chosen.value);
        }}
        className={controlClasses('appearance-none truncate pr-9')}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden
        size={iconSize.small}
        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink-muted"
      />
    </span>
  );
}
