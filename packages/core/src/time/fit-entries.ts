/** Works out how the entries behind one cell of the week change when its total does. */
type EntryMinutes = { id: string; minutes: number };
export type FittedEntries = {
  changed: EntryMinutes[];
  removedIds: string[];
  /** Minutes for a new entry, when there is none to grow. */
  added: number;
};

/** The latest entries change first, so notes and times of earlier work stay as they are. */
export function fitEntries(entries: readonly EntryMinutes[], total: number): FittedEntries {
  const last = entries.at(-1);
  if (!last) return { changed: [], removedIds: [], added: total };

  const difference = total - entries.reduce((sum, { minutes }) => sum + minutes, 0);
  if (difference >= 0) {
    const grown = { id: last.id, minutes: last.minutes + difference };
    return { changed: difference === 0 ? [] : [grown], removedIds: [], added: 0 };
  }
  const result: FittedEntries = { changed: [], removedIds: [], added: 0 };
  let excess = -difference;
  for (const { id, minutes } of entries.toReversed()) {
    if (excess === 0) break;
    if (minutes <= excess) result.removedIds.push(id);
    else result.changed.push({ id, minutes: minutes - excess });
    excess -= Math.min(minutes, excess);
  }
  return result;
}
