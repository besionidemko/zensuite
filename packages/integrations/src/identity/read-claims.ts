/** Reads the profile claims both providers share, rejecting tokens without an email address. */
import * as z from 'zod';
import { IdentityRejectedError } from './identity-provider.ts';
import type { IdTokenClaims } from './openid-connect-provider.ts';

const profileSchema = z.object({
  email: z.email(),
  name: z.string().trim().min(1).optional(),
});

export function readProfile(claims: IdTokenClaims) {
  const profile = profileSchema.safeParse(claims);
  if (!profile.success) {
    throw new IdentityRejectedError('The account has no email address.');
  }
  const { email, name } = profile.data;
  return { email, fullName: name ?? email };
}
