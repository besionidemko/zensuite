/** Suggests a short key from a project's name: initials of several words, or the start of one. */
const LETTERS_OF_ONE_WORD = 4;
const MAXIMUM_LENGTH = 10;

export function suggestProjectKey(name: string) {
  const words = name
    .normalize('NFD')
    .replaceAll(/\p{Diacritic}/gu, '')
    .toUpperCase()
    .split(/[^A-Z0-9]+/)
    .filter(Boolean);
  const [first = ''] = words;
  const letters =
    words.length > 1
      ? words.map((word) => word.charAt(0)).join('')
      : first.slice(0, LETTERS_OF_ONE_WORD);
  // Keys start with a letter.
  return letters.replace(/^\d+/, '').slice(0, MAXIMUM_LENGTH);
}
