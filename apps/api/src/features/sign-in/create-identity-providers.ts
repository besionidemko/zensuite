/** Creates a sign-in client for each provider that has credentials configured. */
import {
  createGoogleIdentityProvider,
  createMicrosoftIdentityProvider,
  type IdentityProvider,
} from '@zensuite/integrations/identity';
import type { Configuration } from '../../configuration.ts';

export function createIdentityProviders({
  google,
  microsoft,
  signInPolicy,
}: Configuration): IdentityProvider[] {
  return [
    ...(google
      ? [
          createGoogleIdentityProvider({
            ...google,
            allowedDomains: signInPolicy.allowedEmailDomains,
          }),
        ]
      : []),
    ...(microsoft ? [createMicrosoftIdentityProvider(microsoft)] : []),
  ];
}
