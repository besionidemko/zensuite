/** Colleagues to mention, shown under the @ being typed. */
import clsx from 'clsx';
import type { PersonReference } from '@zensuite/contracts';
import { Avatar } from '@zensuite/ui';

type MentionListProps = {
  label: string;
  people: PersonReference[];
  activeIndex: number;
  position: { top: number; left: number };
  onChoose: (person: PersonReference) => void;
};

export function MentionList({ label, people, activeIndex, position, onChoose }: MentionListProps) {
  return (
    <ul
      role="listbox"
      aria-label={label}
      className="absolute z-10 w-64 animate-appear rounded-md border border-line bg-surface-raised p-1 shadow-overlay"
      style={position}
    >
      {people.map((person, index) => (
        <li key={person.id} role="option" aria-selected={index === activeIndex}>
          <button
            type="button"
            tabIndex={-1}
            // Pressing must not take the focus away from the text.
            onMouseDown={(event) => {
              event.preventDefault();
              onChoose(person);
            }}
            className={clsx(
              'flex h-control w-full items-center gap-2 rounded-sm px-2 text-left hover:bg-surface-hover',
              index === activeIndex && 'bg-surface-hover',
            )}
          >
            <Avatar fullName={person.fullName} size="small" />
            <span className="truncate">{person.fullName}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
