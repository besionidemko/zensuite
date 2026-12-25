/** Tests the readable line shown for audit entries, including unexpected stored details. */
import { createInstance } from 'i18next';
import { beforeAll, describe, expect, it } from 'vitest';
import type { AuditEvent } from '@zensuite/contracts';
import { describeEvent } from '../src/features/audit-log/describe-event.ts';
import english from '../src/i18n/en.json';

const i18n = createInstance();
beforeAll(() => i18n.init({ lng: 'en', resources: { en: { translation: english } } }));

const describeIn = (event: Pick<AuditEvent, 'action' | 'before' | 'after'>) =>
  describeEvent(event as AuditEvent, { t: i18n.t, list: (items) => items.join(' and ') });

describe('describeEvent', () => {
  it('names the roles before and after a change', () => {
    const line = describeIn({
      action: 'user.roles_changed',
      before: { roles: [] },
      after: { roles: ['hr', 'manager'] },
    });
    expect(line).toContain(english.roles.member);
    expect(line).toContain(`${english.roles.hr} and ${english.roles.manager}`);
  });

  it('explains a refused sign-in', () => {
    const line = describeIn({
      action: 'sign_in.refused',
      before: null,
      after: { email: 'someone@other.example', code: 'domain_not_allowed' },
    });
    expect(line).toContain('someone@other.example');
    expect(line).toContain(english.errors.domain_not_allowed);
  });

  it('stays readable when the stored details are missing or unknown', () => {
    const line = describeIn({ action: 'sign_in.refused', before: null, after: { code: 'old' } });
    expect(line).toContain(english.audit.unknownPerson);
    expect(line).toContain(english.errors.sign_in_failed);
  });

  it('adds nothing when the action says it all', () => {
    expect(describeIn({ action: 'sign_out', before: null, after: null })).toBeUndefined();
  });
});
