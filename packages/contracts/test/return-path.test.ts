/** Tests that no spelling of an address leads away from ZenSuite after sign-in. */
import { describe, expect, it } from 'vitest';
import { safeReturnPath } from '../src/index.ts';

const ORIGIN = 'https://zensuite.example';

describe('safeReturnPath', () => {
  it.each(['/', '/people?search=Arta', '/settings/preferences#region'])('keeps %s', (path) => {
    expect(safeReturnPath(path, ORIGIN)).toBe(path);
  });

  it.each([
    undefined,
    '',
    'people',
    'https://evil.example/',
    '//evil.example',
    String.raw`/\evil.example`,
    '/\t/evil.example',
    'javascript:alert(1)',
  ])('replaces %j with the start page', (path) => {
    expect(safeReturnPath(path, ORIGIN)).toBe('/');
  });

  it.each(['/.//evil.example/x', '/people/..//evil.example/x', String.raw`/./\evil.example/x`])(
    'keeps %s on this site',
    (path) => {
      const target = new URL(safeReturnPath(path, ORIGIN), ORIGIN);
      expect(target.href).toBe(`${ORIGIN}/evil.example/x`);
    },
  );
});
