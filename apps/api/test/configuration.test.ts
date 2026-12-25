/** Checks that unsafe or incomplete configuration stops the API from starting. */
import { describe, expect, it } from 'vitest';
import { readConfiguration } from '../src/configuration.ts';
import { validEnvironment } from './test-server.ts';

describe('readConfiguration', () => {
  it('normalises lists and leaves out providers without full credentials', () => {
    const configuration = readConfiguration({
      ...validEnvironment,
      ALLOWED_EMAIL_DOMAINS: ' Zentech.example, zentech.dev ,',
      GOOGLE_CLIENT_ID: 'only-an-id',
      GOOGLE_CLIENT_SECRET: '',
    });
    expect(configuration.signInPolicy.allowedEmailDomains).toEqual([
      'zentech.example',
      'zentech.dev',
    ]);
    expect(configuration.google).toBeUndefined();
  });

  it.each([
    ['development sign-in', { DEVELOPMENT_SIGN_IN: 'true' }, 'DEVELOPMENT_SIGN_IN'],
    ['plain http', { PUBLIC_URL: 'http://zensuite.example' }, 'PUBLIC_URL'],
    ['no company domain', { ALLOWED_EMAIL_DOMAINS: '' }, 'ALLOWED_EMAIL_DOMAINS'],
  ])('refuses %s in production', (_case, changes, variable) => {
    expect(() =>
      readConfiguration({ ...validEnvironment, NODE_ENV: 'production', ...changes }),
    ).toThrow(variable);
  });

  it('treats a missing NODE_ENV as production', () => {
    const environment = { ...validEnvironment, NODE_ENV: undefined };
    expect(readConfiguration(environment).environment).toBe('production');
  });
});
