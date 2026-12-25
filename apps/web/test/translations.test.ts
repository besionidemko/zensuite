/** Keeps both languages complete: same keys, same placeholders, no empty text. */
import { describe, expect, it } from 'vitest';
import english from '../src/i18n/en.json';
import albanian from '../src/i18n/sq.json';

type Texts = { [key: string]: string | Texts };

function flatten(texts: Texts, prefix = ''): [string, string][] {
  return Object.entries(texts).flatMap(([key, value]): [string, string][] =>
    typeof value === 'string' ? [[prefix + key, value]] : flatten(value, `${prefix}${key}.`),
  );
}

const placeholders = (text: string) => (text.match(/\{\{\w+\}\}/g) ?? []).sort();

const englishTexts = new Map(flatten(english));
const albanianTexts = new Map(flatten(albanian));

describe('translations', () => {
  it('has the same keys in English and Albanian', () => {
    expect([...albanianTexts.keys()].sort()).toEqual([...englishTexts.keys()].sort());
  });

  it('has no empty text', () => {
    const empty = [...englishTexts, ...albanianTexts].filter(([, text]) => text.trim() === '');
    expect(empty).toEqual([]);
  });

  it('uses the same placeholders in both languages', () => {
    const different = [...englishTexts].filter(
      ([key, text]) =>
        placeholders(text).join() !== placeholders(albanianTexts.get(key) ?? '').join(),
    );
    expect(different).toEqual([]);
  });
});
