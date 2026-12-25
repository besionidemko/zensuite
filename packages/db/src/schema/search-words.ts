/** Every word used in tasks, so a misspelled search can be matched to words that exist. */
import { index, pgTable, text } from 'drizzle-orm/pg-core';

/** Filled by a trigger on tasks. */
export const searchWords = pgTable('search_words', { word: text().primaryKey() }, (table) => [
  index('search_words_similarity_index').using('gin', table.word.op('gin_trgm_ops')),
]);
