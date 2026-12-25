/** Microsoft Entra ID sign-in, limited to the company's own tenant. */
import { IdentityRejectedError, type IdentityProvider } from './identity-provider.ts';
import { createOpenIdConnectProvider } from './openid-connect-provider.ts';
import { readProfile } from './read-claims.ts';

type MicrosoftOptions = {
  tenantId: string;
  clientId: string;
  clientSecret: string;
  issuer?: string;
  allowInsecureIssuer?: boolean;
};

export function createMicrosoftIdentityProvider(options: MicrosoftOptions): IdentityProvider {
  return createOpenIdConnectProvider({
    id: 'microsoft',
    issuer: options.issuer ?? `https://login.microsoftonline.com/${options.tenantId}/v2.0`,
    clientId: options.clientId,
    clientSecret: options.clientSecret,
    allowInsecureIssuer: options.allowInsecureIssuer ?? false,
    authorizationParameters: { prompt: 'select_account' },
    readIdentity(claims) {
      if (claims.tid !== options.tenantId) {
        throw new IdentityRejectedError('This Microsoft account does not belong to the company.');
      }
      return readProfile(claims);
    },
  });
}
