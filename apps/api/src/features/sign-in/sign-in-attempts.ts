/** Remembers a started sign-in in Redis until the browser returns. Each one works once. */
import type { Redis } from 'ioredis';
import * as z from 'zod';
import { identityProviderIdSchema } from '@zensuite/contracts';

export const SIGN_IN_ATTEMPT_SECONDS = 600;

const signInAttemptSchema = z.object({
  provider: identityProviderIdSchema,
  returnTo: z.string(),
  checks: z.object({ state: z.string(), nonce: z.string(), codeVerifier: z.string() }),
});
export type SignInAttempt = z.infer<typeof signInAttemptSchema>;

const keyOf = (state: string) => `sign-in-attempt:${state}`;

export async function rememberSignInAttempt(redis: Redis, attempt: SignInAttempt) {
  await redis.set(
    keyOf(attempt.checks.state),
    JSON.stringify(attempt),
    'EX',
    SIGN_IN_ATTEMPT_SECONDS,
  );
}

export async function takeSignInAttempt(redis: Redis, state: string) {
  const stored = await redis.getdel(keyOf(state));
  return stored === null ? undefined : signInAttemptSchema.parse(JSON.parse(stored));
}
