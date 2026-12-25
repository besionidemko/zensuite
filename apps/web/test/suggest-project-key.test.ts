/** Tests that every suggested project key is one the API accepts. */
import { describe, expect, it } from 'vitest';
import { suggestProjectKey } from '../src/features/projects/suggest-project-key.ts';

describe('suggestProjectKey', () => {
  it.each([
    ['Client Portal', 'CP'],
    ['Website', 'WEBS'],
    ['Çelësi i Ëndrrave', 'CIE'],
    ['3D viewer', 'V'],
    ['2026 Budget Plan', 'BP'],
    ['', ''],
    ['!!!', ''],
    ['a b c d e f g h i j k l', 'ABCDEFGHIJ'],
  ])('suggests a key for "%s"', (name, key) => {
    expect(suggestProjectKey(name)).toBe(key);
  });
});
