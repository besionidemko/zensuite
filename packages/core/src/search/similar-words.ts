/** Rewrites a search so that misspelled words also find the words they were meant to be. */
import { sql } from 'drizzle-orm';
import { searchWords, type Database } from '@zensuite/db';
import { wordsIn } from './prefix-query.ts';

const SUGGESTIONS_PER_WORD = 3;

/** Nothing when no known word looks like any of the typed ones. */
export async function similarWordsQuery(
  database: Database,
  text: string,
): Promise<string | undefined> {
  const typedWords = wordsIn(text);
  const { rows } = await database.execute<{ place: string; word: string }>(sql`
    SELECT typed.place, known.word
    FROM unnest(${sql.param(typedWords)}::text[]) WITH ORDINALITY AS typed (word, place)
    CROSS JOIN LATERAL (
      SELECT ${searchWords.word} FROM ${searchWords}
      WHERE ${searchWords.word} % typed.word AND ${searchWords.word} <> typed.word
      ORDER BY similarity(${searchWords.word}, typed.word) DESC, ${searchWords.word}
      LIMIT ${SUGGESTIONS_PER_WORD}
    ) AS known
  `);
  if (rows.length === 0) return undefined;

  return typedWords
    .map((typed, index) => {
      const similar = rows.filter((row) => Number(row.place) === index + 1);
      return `(${[`${typed}:*`, ...similar.map((row) => row.word)].join(' | ')})`;
    })
    .join(' & ');
}
