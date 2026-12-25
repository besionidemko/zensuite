/** Search box that reports the text once typing pauses, so each letter does not cause a request. */
import { useEffect, useRef, useState } from 'react';
import { SearchInput } from '@zensuite/ui';

const TYPING_PAUSE = 250;

type FilterSearchProps = {
  label: string;
  initialValue: string;
  onSearch: (text: string | undefined) => void;
  className?: string;
};

export function FilterSearch({ label, initialValue, onSearch, className }: FilterSearchProps) {
  const [text, setText] = useState(initialValue);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function handleChange(value: string) {
    setText(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onSearch(value.trim() || undefined), TYPING_PAUSE);
  }

  return (
    <SearchInput
      label={label}
      value={text}
      onValueChange={handleChange}
      {...(className !== undefined && { className })}
    />
  );
}
