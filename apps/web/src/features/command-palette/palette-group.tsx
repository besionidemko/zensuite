/** Entries of the command palette that belong together. */
import { Command } from 'cmdk';
import type { ReactNode } from 'react';

export type PaletteEntry = {
  id: string;
  label: string;
  /** Shown at the end of the line, such as a task's key. */
  detail?: string;
  icon: ReactNode;
  run: () => void;
};

type PaletteGroupProps = {
  heading: string;
  entries: PaletteEntry[];
  onChoose: (entry: PaletteEntry) => void;
};

export function PaletteGroup({ heading, entries, onChoose }: PaletteGroupProps) {
  if (entries.length === 0) return null;
  return (
    <Command.Group
      heading={heading}
      className="pb-2 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-ink-muted"
    >
      {entries.map((entry) => (
        <Command.Item
          key={entry.id}
          value={entry.id}
          onSelect={() => onChoose(entry)}
          className="flex min-h-control cursor-pointer items-center gap-3 rounded-sm px-2 py-1 data-[selected=true]:bg-surface-hover"
        >
          <span className="inline-flex shrink-0 text-ink-muted">{entry.icon}</span>
          <span className="min-w-0 flex-1 truncate">{entry.label}</span>
          {entry.detail && (
            <span className="max-w-40 truncate text-sm text-ink-muted">{entry.detail}</span>
          )}
        </Command.Item>
      ))}
    </Command.Group>
  );
}
