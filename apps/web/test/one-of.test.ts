/** Tests that values from the address bar are used only when they are known. */
import { describe, expect, it } from 'vitest';
import { oneOf, textOrNothing } from '../src/one-of.ts';

describe('values from the address bar', () => {
  it('accepts known values only', () => {
    expect(oneOf(['active', 'deactivated'], 'active')).toBe('active');
    for (const unknown of ['deleted', '', 1, null, undefined, ['active']]) {
      expect(oneOf(['active', 'deactivated'], unknown)).toBeUndefined();
    }
  });

  it('accepts text, and numbers typed as text', () => {
    expect(textOrNothing('Arta')).toBe('Arta');
    expect(textOrNothing(42)).toBe('42');
    for (const nothing of ['', null, undefined, {}, []]) {
      expect(textOrNothing(nothing)).toBeUndefined();
    }
  });
});
