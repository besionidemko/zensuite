/** Search box that reports the text once typing pauses, so each letter does not cause a request. */
import { useEffect, useRef, useState } from 'react';
import { SearchInput } from '@zensuite/ui';

const TYPING_PAUSE = 250;

type FilterSearchProps = {
  label: string;
  /** The search in effect. When it is changed from outside, such as cleared, the box follows. */
  value: string;
  onSearch: (text: string | undefined) => void;
  className?: string;
};

export function FilterSearch({ label, value, onSearch, className }: FilterSearchProps) {
  const [text, setText] = useState(value);
  const [previousValue, setPreviousValue] = useState(value);
  const [reported, setReported] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  if (value !== previousValue) {
    setPreviousValue(value);
    // The box's own search coming back must not remove letters typed since.
    if (value !== reported) setText(value);
  }

  function handleChange(typed: string) {
    setText(typed);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const search = typed.trim();
      setReported(search);
      onSearch(search || undefined);
    }, TYPING_PAUSE);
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
