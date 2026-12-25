/** What every identity provider offers, whatever company runs it. */
import type { IdentityProviderId, VerifiedIdentity } from '@zensuite/contracts';

/** Secrets created when a sign-in starts and checked when the person returns. */
export type SignInChecks = {
  state: string;
  nonce: string;
  codeVerifier: string;
};

export interface IdentityProvider {
  readonly id: IdentityProviderId;
  /** Where to send the browser, and what to remember until it returns. */
  startSignIn(redirectUrl: string): Promise<{ authorizationUrl: string; checks: SignInChecks }>;
  /** Exchanges the returned code and proves who the person is. */
  completeSignIn(callbackUrl: string, checks: SignInChecks): Promise<VerifiedIdentity>;
}

/** The provider answered, but its answer does not prove a company identity. */
export class IdentityRejectedError extends Error {
  override readonly name = 'IdentityRejectedError';
}
