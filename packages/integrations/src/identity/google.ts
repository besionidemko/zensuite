/** Google sign-in, limited to the company's Google Workspace domains. */
import { IdentityRejectedError, type IdentityProvider } from './identity-provider.ts';
import { createOpenIdConnectProvider } from './openid-connect-provider.ts';
import { readProfile } from './read-claims.ts';

const GOOGLE_ISSUER = 'https://accounts.google.com';

type GoogleOptions = {
  clientId: string;
  clientSecret: string;
  allowedDomains: readonly string[];
  issuer?: string;
  allowInsecureIssuer?: boolean;
};

export function createGoogleIdentityProvider(options: GoogleOptions): IdentityProvider {
  return createOpenIdConnectProvider({
    id: 'google',
    issuer: options.issuer ?? GOOGLE_ISSUER,
    clientId: options.clientId,
    clientSecret: options.clientSecret,
    allowInsecureIssuer: options.allowInsecureIssuer ?? false,
    // The domain here only filters Google's account chooser; the claim below is the real check.
    authorizationParameters: { hd: options.allowedDomains[0] ?? '*', prompt: 'select_account' },
    readIdentity(claims) {
      // Google documents `hd` as the only proof that an account belongs to an organisation.
      const isCompanyAccount =
        typeof claims.hd === 'string' && options.allowedDomains.includes(claims.hd);
      if (!isCompanyAccount || claims.email_verified !== true) {
        throw new IdentityRejectedError('This Google account does not belong to the company.');
      }
      return readProfile(claims);
    },
  });
}
