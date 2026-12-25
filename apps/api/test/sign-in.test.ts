/** Walks through the full sign-in redirect flow with the real client and a local issuer. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createGoogleIdentityProvider } from '@zensuite/integrations/identity';
import { startFakeIssuer, type FakeClaims } from '@zensuite/integrations/identity/fake';
import { SESSION_COOKIE, startTestServer, type TestServer } from './test-server.ts';

let app: TestServer;
let issuer: Awaited<ReturnType<typeof startFakeIssuer>>;

beforeAll(async () => {
  issuer = await startFakeIssuer();
  app = await startTestServer([
    createGoogleIdentityProvider({
      issuer: issuer.issuer,
      allowInsecureIssuer: true,
      clientId: 'zensuite',
      clientSecret: 'test-only',
      allowedDomains: ['zentech.example'],
    }),
  ]);
});
afterAll(async () => {
  await app.stop();
  await issuer.stop();
});

const companyClaims: FakeClaims = {
  sub: 'person-1',
  email: 'ana.prifti@zentech.example',
  email_verified: true,
  hd: 'zentech.example',
  name: 'Ana Prifti',
};

const pathOf = (url: string) => new URL(url).pathname + new URL(url).search;

async function startSignIn(returnTo = '/people') {
  const response = await app.server.inject({
    url: '/api/auth/google/start',
    query: { returnTo },
  });
  const cookies = Object.fromEntries(response.cookies.map(({ name, value }) => [name, value]));
  return { authorizationUrl: response.headers.location ?? '', cookies };
}

async function signIn(claims: FakeClaims, returnTo?: string) {
  const { authorizationUrl, cookies } = await startSignIn(returnTo);
  const callbackUrl = pathOf(issuer.approve(authorizationUrl, claims));
  const response = await app.server.inject({ url: callbackUrl, cookies });
  return { response, callbackUrl, cookies };
}

describe('sign-in', () => {
  it('lists only configured providers', async () => {
    const response = await app.server.inject({ url: '/api/auth/providers' });
    expect(response.json()).toEqual({ providers: ['google'] });
    const missing = await app.server.inject({ url: '/api/auth/microsoft/start' });
    expect(missing.statusCode).toBe(404);
  });

  it('opens a session in a protected cookie and returns to the requested page', async () => {
    const { response } = await signIn(companyClaims, '/settings/preferences?tab=1');
    expect(response.headers.location).toBe('/settings/preferences?tab=1');

    const cookie = response.cookies.find(({ name }) => name === SESSION_COOKIE);
    expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: 'Lax', path: '/' });
    const me = await app.server.inject({
      url: '/api/me',
      cookies: { [SESSION_COOKIE]: cookie?.value ?? '' },
    });
    expect(me.json()).toMatchObject({ fullName: 'Ana Prifti', roles: ['member'] });
  });

  it('refuses an account outside the company without opening a session', async () => {
    const { response } = await signIn({ ...companyClaims, sub: 'other', hd: 'other.example' });
    expect(response.headers.location).toBe('/sign-in?error=domain_not_allowed');
    expect(response.cookies.map(({ name }) => name)).not.toContain(SESSION_COOKIE);
  });

  it('refuses a callback that is replayed', async () => {
    const { callbackUrl, cookies } = await signIn(companyClaims);
    const replay = await app.server.inject({ url: callbackUrl, cookies });
    expect(replay.headers.location).toBe('/sign-in?error=sign_in_failed');
  });

  it('refuses a callback in a browser that did not start the sign-in', async () => {
    const { authorizationUrl } = await startSignIn();
    const response = await app.server.inject({
      url: pathOf(issuer.approve(authorizationUrl, companyClaims)),
    });
    expect(response.headers.location).toBe('/sign-in?error=sign_in_failed');
  });

  it.each(['https://evil.example/', '//evil.example', String.raw`/\evil.example`, 'people'])(
    'never redirects to %s',
    async (returnTo) => {
      const { response } = await signIn(companyClaims, returnTo);
      expect(response.headers.location).toBe('/');
    },
  );

  it('stays on this site when the address only looks like a path', async () => {
    const { response } = await signIn(companyClaims, '/.//evil.example/x');
    expect(response.headers.location).toBe('/evil.example/x');
  });

  it('does not offer development sign-in unless it is registered', async () => {
    const response = await app.server.inject({ url: '/api/auth/development/people' });
    expect(response.statusCode).toBe(404);
  });
});
