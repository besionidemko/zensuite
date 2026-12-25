/** The two halves of an external sign-in: leaving for the provider and coming back. */
import type { FastifyReply, FastifyRequest } from 'fastify';
import { safeReturnPath, type IdentityProviderId } from '@zensuite/contracts';
import { DomainError, signInWithIdentity } from '@zensuite/core';
import type { ServerDependencies } from '../../server-dependencies.ts';
import { setSessionCookie } from './session-cookie.ts';
import {
  rememberSignInAttempt,
  SIGN_IN_ATTEMPT_SECONDS,
  takeSignInAttempt,
} from './sign-in-attempts.ts';

/** Ties a sign-in to the browser that started it. */
const ATTEMPT_COOKIE = 'zensuite_sign_in';
const ATTEMPT_COOKIE_PATH = '/api/auth';

export function createSignInFlow(dependencies: ServerDependencies) {
  const { configuration, database, redis, identityProviders } = dependencies;

  function requireProvider(id: IdentityProviderId) {
    const provider = identityProviders.find((candidate) => candidate.id === id);
    if (!provider) throw new DomainError('not_found', 'This way of signing in is not set up.');
    return provider;
  }

  const callbackUrl = (id: IdentityProviderId) =>
    `${configuration.publicOrigin}/api/auth/${id}/callback`;

  return {
    /** Remembers the attempt and returns the provider's page to go to. */
    async start(reply: FastifyReply, id: IdentityProviderId, requestedReturn?: string) {
      const { authorizationUrl, checks } = await requireProvider(id).startSignIn(callbackUrl(id));
      const returnTo = safeReturnPath(requestedReturn, configuration.publicOrigin);
      await rememberSignInAttempt(redis, { provider: id, returnTo, checks });
      reply.setCookie(ATTEMPT_COOKIE, checks.state, {
        path: ATTEMPT_COOKIE_PATH,
        httpOnly: true,
        secure: configuration.usesHttps,
        sameSite: 'lax',
        maxAge: SIGN_IN_ATTEMPT_SECONDS,
      });
      return authorizationUrl;
    },

    /** Verifies the provider's answer, starts a session and returns the page to open. */
    async complete(request: FastifyRequest, reply: FastifyReply, id: IdentityProviderId) {
      reply.clearCookie(ATTEMPT_COOKIE, { path: ATTEMPT_COOKIE_PATH });
      const state = request.cookies[ATTEMPT_COOKIE];
      const attempt = state ? await takeSignInAttempt(redis, state) : undefined;
      if (attempt?.provider !== id) {
        throw new DomainError('sign_in_failed', 'This sign-in expired or was already used.');
      }
      const returnedUrl = new URL(request.url, configuration.publicOrigin);
      const identity = await requireProvider(id).completeSignIn(
        callbackUrl(id) + returnedUrl.search,
        attempt.checks,
      );
      const session = await signInWithIdentity(
        { database, requestId: request.id },
        identity,
        configuration.signInPolicy,
        request.headers['user-agent'],
      );
      setSessionCookie(reply, configuration, session);
      return attempt.returnTo;
    },
  };
}
