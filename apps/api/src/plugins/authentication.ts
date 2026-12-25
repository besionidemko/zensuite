/** Requires a valid session on every route in its scope and exposes who is acting. */
import type { FastifyInstance, FastifyRequest } from 'fastify';
import {
  authenticateSession,
  DomainError,
  type ActorContext,
  type AuthenticatedSession,
} from '@zensuite/core';
import { readSessionToken } from '../features/sign-in/session-cookie.ts';
import type { ServerDependencies } from '../server-dependencies.ts';

export type SignedInRequest = { sessionId: string; context: ActorContext };

declare module 'fastify' {
  interface FastifyRequest {
    signedIn: SignedInRequest | null;
  }
}

export function registerAuthentication(
  server: FastifyInstance,
  { configuration, database }: ServerDependencies,
  publish: ActorContext['publish'],
) {
  server.decorateRequest('signedIn', null);
  server.addHook('onRequest', async (request) => {
    const token = readSessionToken(request, configuration);
    const session: AuthenticatedSession | undefined = token
      ? await authenticateSession(database, token)
      : undefined;
    if (!session) throw new DomainError('unauthenticated', 'Sign in to continue.');

    request.signedIn = {
      sessionId: session.sessionId,
      context: { database, actor: session.actor, requestId: request.id, publish },
    };
  });
}

export function signedInRequest(request: FastifyRequest): SignedInRequest {
  if (!request.signedIn) {
    throw new Error('This route must be registered in the signed-in scope.');
  }
  return request.signedIn;
}

export function actorContextOf(request: FastifyRequest): ActorContext {
  return signedInRequest(request).context;
}
