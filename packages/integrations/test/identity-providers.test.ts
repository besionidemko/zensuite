/** Runs both real sign-in clients against a local issuer that signs real tokens. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createGoogleIdentityProvider,
  createMicrosoftIdentityProvider,
  type IdentityProvider,
  type SignInChecks,
} from '../src/identity/index.ts';
import { startFakeIssuer, type FakeClaims } from '../src/identity/fake-issuer.ts';

const REDIRECT_URL = 'https://zensuite.example/api/auth/callback';
const TENANT_ID = '11111111-2222-3333-4444-555555555555';

let issuer: Awaited<ReturnType<typeof startFakeIssuer>>;
let google: IdentityProvider;
let microsoft: IdentityProvider;

beforeAll(async () => {
  issuer = await startFakeIssuer();
  const shared = {
    issuer: issuer.issuer,
    allowInsecureIssuer: true,
    clientId: 'zensuite',
    clientSecret: 'test-only',
  };
  google = createGoogleIdentityProvider({ ...shared, allowedDomains: ['zentech.example'] });
  microsoft = createMicrosoftIdentityProvider({ ...shared, tenantId: TENANT_ID });
});
afterAll(() => issuer.stop());

const googleClaims: FakeClaims = {
  sub: 'google-person',
  email: 'ana.prifti@zentech.example',
  email_verified: true,
  hd: 'zentech.example',
  name: 'Ana Prifti',
};
const microsoftClaims: FakeClaims = {
  sub: 'microsoft-person',
  tid: TENANT_ID,
  email: 'luan.meta@zentech.example',
  name: 'Luan Meta',
};

async function signIn(
  provider: IdentityProvider,
  claims: FakeClaims,
  changeChecks: (checks: SignInChecks) => SignInChecks = (checks) => checks,
) {
  const { authorizationUrl, checks } = await provider.startSignIn(REDIRECT_URL);
  return provider.completeSignIn(issuer.approve(authorizationUrl, claims), changeChecks(checks));
}

describe('Google', () => {
  it('accepts a company account', async () => {
    expect(await signIn(google, googleClaims)).toEqual({
      provider: 'google',
      subject: 'google-person',
      email: 'ana.prifti@zentech.example',
      fullName: 'Ana Prifti',
    });
  });

  it.each([
    ['a personal account that uses a company email', { hd: undefined }],
    ['another organisation', { hd: 'other.example' }],
    ['an unverified email', { email_verified: false }],
  ])('rejects %s', async (_case, changes) => {
    await expect(signIn(google, { ...googleClaims, ...changes })).rejects.toMatchObject({
      name: 'IdentityRejectedError',
    });
  });
});

describe('Microsoft', () => {
  it('accepts an account from the company tenant and falls back to the email as name', async () => {
    expect(await signIn(microsoft, { ...microsoftClaims, name: undefined })).toMatchObject({
      provider: 'microsoft',
      fullName: 'luan.meta@zentech.example',
    });
  });

  it.each([
    ['another tenant', { tid: '99999999-2222-3333-4444-555555555555' }],
    ['an account without an email', { email: undefined }],
  ])('rejects %s', async (_case, changes) => {
    await expect(signIn(microsoft, { ...microsoftClaims, ...changes })).rejects.toMatchObject({
      name: 'IdentityRejectedError',
    });
  });
});

describe('protocol checks', () => {
  it.each(['state', 'nonce', 'codeVerifier'] as const)(
    'fails when the %s does not match the sign-in that was started',
    async (check) => {
      const forged = 'x'.repeat(43);
      await expect(
        signIn(google, googleClaims, (checks) => ({ ...checks, [check]: forged })),
      ).rejects.toThrow();
    },
  );

  it('fails when a callback is used twice', async () => {
    const { authorizationUrl, checks } = await google.startSignIn(REDIRECT_URL);
    const callbackUrl = issuer.approve(authorizationUrl, googleClaims);
    await google.completeSignIn(callbackUrl, checks);
    await expect(google.completeSignIn(callbackUrl, checks)).rejects.toThrow();
  });
});
