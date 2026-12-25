/** Choice of one or several values from a list that can be searched by typing. */
import { Command } from 'cmdk';
import { Check } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { iconSize } from '../icon-size.ts';
import { Popover } from './popover.tsx';

/** Short lists are quicker to read than to search. */
const SEARCHABLE_LENGTH = 8;

export type PickerOption<Value extends string> = { value: Value; label: string; icon?: ReactNode };

type PickerProps<Value extends string> = {
  /** Names the list for screen readers. */
  label: string;
  trigger: ReactNode;
  options: readonly PickerOption<Value>[];
  selected: readonly Value[];
  searchLabel: string;
  emptyText: string;
  align?: 'start' | 'end';
  /** Set when the options come from a search elsewhere, instead of being filtered here. */
  onSearch?: (text: string) => void;
} & (
  | { isMultiple: true; onChange: (selected: Value[]) => void }
  | { isMultiple?: false; onChange: (selected: Value) => void }
);

export function Picker<Value extends string>(props: PickerProps<Value>) {
  const { label, trigger, options, selected, searchLabel, emptyText, align, onSearch } = props;
  const [isOpen, setIsOpen] = useState(false);
  const isSearchable = onSearch !== undefined || options.length >= SEARCHABLE_LENGTH;

  function choose(value: Value) {
    if (props.isMultiple) {
      const isChosen = selected.includes(value);
      props.onChange(isChosen ? selected.filter((item) => item !== value) : [...selected, value]);
      return;
    }
    setIsOpen(false);
    props.onChange(value);
  }

  return (
    <Popover
      label={label}
      trigger={trigger}
      open={isOpen}
      onOpenChange={setIsOpen}
      {...(align && { align })}
    >
      <Command label={label} className="w-64 outline-none" shouldFilter={isSearchable && !onSearch}>
        <Command.Input
          placeholder={searchLabel}
          aria-label={searchLabel}
          autoFocus
          {...(onSearch && { onValueChange: onSearch })}
          // Short lists hide the field but keep it, because it also moves through the list.
          className={
            isSearchable
              ? 'h-control w-full border-b border-line bg-transparent px-3 outline-none placeholder:text-ink-muted pointer-coarse:text-lg'
              : 'sr-only'
          }
        />
        <Command.List label={label} className="max-h-72 overflow-y-auto p-1">
          <Command.Empty className="px-2 py-3 text-ink-muted">{emptyText}</Command.Empty>
          {options.map((option) => (
            <Command.Item
              key={option.value}
              value={option.value}
              keywords={[option.label]}
              onSelect={() => choose(option.value)}
              aria-checked={selected.includes(option.value)}
              className="flex min-h-control cursor-pointer items-center gap-2 rounded-sm px-2 py-1 data-[selected=true]:bg-surface-hover"
            >
              {option.icon}
              <span className="min-w-0 flex-1 truncate">{option.label}</span>
              {selected.includes(option.value) && (
                <Check aria-hidden size={iconSize.small} className="shrink-0 text-accent-ink" />
              )}
            </Command.Item>
          ))}
        </Command.List>
      </Command>
    </Popover>
  );
}
