/**
 * Authorization code flow with PKCE, shared by all providers. Each
 * provider adds only its issuer and its proof of company membership.
 */
import * as openid from 'openid-client';
import type { IdentityProviderId, VerifiedIdentity } from '@zensuite/contracts';
import type { IdentityProvider } from './identity-provider.ts';

export type IdTokenClaims = NonNullable<
  ReturnType<Awaited<ReturnType<typeof openid.authorizationCodeGrant>>['claims']>
>;

type OpenIdConnectOptions = {
  id: IdentityProviderId;
  issuer: string;
  clientId: string;
  clientSecret: string;
  authorizationParameters: Record<string, string>;
  /** Only for the local fake issuer, which has no TLS certificate. */
  allowInsecureIssuer?: boolean;
  /** Throws IdentityRejectedError when the claims do not prove company membership. */
  readIdentity: (claims: IdTokenClaims) => Omit<VerifiedIdentity, 'provider' | 'subject'>;
};

export function createOpenIdConnectProvider(options: OpenIdConnectOptions): IdentityProvider {
  let configuration: Promise<openid.Configuration> | undefined;

  /** Discovery runs on first use, so a provider that is down cannot stop ZenSuite from starting. */
  function discover() {
    configuration ??= openid
      .discovery(new URL(options.issuer), options.clientId, options.clientSecret, undefined, {
        execute: [
          openid.enableNonRepudiationChecks,
          // eslint-disable-next-line @typescript-eslint/no-deprecated -- marked deprecated only as a warning; tests use a local issuer without TLS
          ...(options.allowInsecureIssuer ? [openid.allowInsecureRequests] : []),
        ],
      })
      .catch((error: unknown) => {
        configuration = undefined;
        throw error;
      });
    return configuration;
  }

  return {
    id: options.id,

    async startSignIn(redirectUrl) {
      const checks = {
        state: openid.randomState(),
        nonce: openid.randomNonce(),
        codeVerifier: openid.randomPKCECodeVerifier(),
      };
      const authorizationUrl = openid.buildAuthorizationUrl(await discover(), {
        ...options.authorizationParameters,
        redirect_uri: redirectUrl,
        scope: 'openid email profile',
        state: checks.state,
        nonce: checks.nonce,
        code_challenge: await openid.calculatePKCECodeChallenge(checks.codeVerifier),
        code_challenge_method: 'S256',
      });
      return { authorizationUrl: authorizationUrl.href, checks };
    },

    async completeSignIn(callbackUrl, checks) {
      const tokens = await openid.authorizationCodeGrant(await discover(), new URL(callbackUrl), {
        expectedState: checks.state,
        expectedNonce: checks.nonce,
        pkceCodeVerifier: checks.codeVerifier,
        idTokenExpected: true,
      });
      const claims = tokens.claims();
      if (!claims) throw new Error('The identity provider returned no ID token.');
      return { provider: options.id, subject: claims.sub, ...options.readIdentity(claims) };
    },
  };
}
