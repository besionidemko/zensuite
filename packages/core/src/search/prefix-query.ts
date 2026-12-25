/** Turns typed words into a full-text query where every word may still be incomplete. */
const DIACRITICS = /\p{Diacritic}/gu;
const WORDS = /[\p{Letter}\p{Number}]+/gu;

export function wordsIn(text: string): string[] {
  return text.normalize('NFD').replaceAll(DIACRITICS, '').toLowerCase().match(WORDS) ?? [];
}

/** Empty when the text holds no letters or digits. */
export const prefixQuery = (text: string) =>
  wordsIn(text)
    .map((word) => `${word}:*`)
    .join(' & ');
