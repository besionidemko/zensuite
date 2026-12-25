/** Text input for filtering a list, with a search icon and a name for screen readers. */
import clsx from 'clsx';
import { Search } from 'lucide-react';
import { iconSize } from '../icon-size.ts';
import { controlClasses } from './control-classes.ts';

type SearchInputProps = {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
};

export function SearchInput({ label, value, onValueChange, className }: SearchInputProps) {
  return (
    <span className={clsx('relative inline-flex w-full', className)}>
      <Search
        aria-hidden
        size={iconSize.small}
        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted"
      />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        className={controlClasses('pl-9')}
      />
    </span>
  );
}
