/** Puts tasks in the order of their project. */
export type Ranked = { rank: string };

/** Ranks are compared character by character, exactly as the database does. */
export function compareRanks(first: Ranked, second: Ranked) {
  if (first.rank === second.rank) return 0;
  return first.rank < second.rank ? -1 : 1;
}
