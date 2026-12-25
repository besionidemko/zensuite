/** Identity providers offered on the sign-in page. */
import * as z from 'zod';
import { identityProviderIds, type IdentityProviderId } from './values.ts';

export const identityProviderIdSchema = z.enum(identityProviderIds);

export const signInOptionsSchema = z.object({
  providers: z.array(identityProviderIdSchema),
});
export type SignInOptions = z.infer<typeof signInOptionsSchema>;

/** What a provider proved about the person signing in. */
export type VerifiedIdentity = {
  provider: IdentityProviderId;
  subject: string;
  email: string;
  fullName: string;
};
