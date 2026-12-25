/** Edits a settings list as a whole: nothing changes for others until it is saved. */
import { useState } from 'react';

export type ListItem = { id?: string | undefined; name: string };
/** The key keeps rows apart while new ones have no id yet. */
type DraftRow<Item> = { rowKey: string; item: Item };

export function useListDraft<Item extends ListItem>(savedItems: readonly Item[]) {
  const [draft, setDraft] = useState<DraftRow<Item>[]>();
  const rows = draft ?? savedItems.map((item) => ({ rowKey: item.id ?? item.name, item }));

  function edit(rowKey: string, toNext: (item: Item) => Item) {
    setDraft(rows.map((row) => (row.rowKey === rowKey ? { rowKey, item: toNext(row.item) } : row)));
  }

  function move(index: number, step: -1 | 1) {
    const next = [...rows];
    const [row] = next.splice(index, 1);
    if (row) next.splice(index + step, 0, row);
    setDraft(next);
  }

  return {
    rows,
    items: rows.map(({ item }) => item),
    isChanged: draft !== undefined,
    add: (item: Item) => setDraft([...rows, { rowKey: crypto.randomUUID(), item }]),
    rename: (rowKey: string, name: string) => edit(rowKey, (item) => ({ ...item, name })),
    change: (rowKey: string, changes: Partial<Item>) =>
      edit(rowKey, (item) => ({ ...item, ...changes })),
    remove: (rowKey: string) => setDraft(rows.filter((row) => row.rowKey !== rowKey)),
    move,
    reset: () => setDraft(undefined),
  };
}

export type ListDraft<Item extends ListItem> = ReturnType<typeof useListDraft<Item>>;
