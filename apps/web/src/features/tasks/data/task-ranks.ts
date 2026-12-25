/** Gives a moved task its new rank before the server has answered. */
import { generateKeyBetween } from 'fractional-indexing';
import type { Ranked } from './compare-ranks.ts';

/** A rank between two neighbors, either of which can be missing at the ends of a list. */
export function rankBetween(before: Ranked | undefined, after: Ranked | undefined) {
  const start = before?.rank ?? null;
  const end = after?.rank ?? null;
  // Neighbors that share a rank for a moment have nothing between them.
  const hasSpace = start === null || end === null || start < end;
  return generateKeyBetween(start, hasSpace ? end : null);
}
