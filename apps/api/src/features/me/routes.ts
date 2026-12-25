/** The signed-in person's profile, preferences and sessions. */
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import * as z from 'zod';
import {
  currentUserSchema,
  openSessionsSchema,
  updatePreferencesSchema,
} from '@zensuite/contracts';
import { endOwnSession, getCurrentUser, listOpenSessions, updatePreferences } from '@zensuite/core';
import type { Configuration } from '../../configuration.ts';
import { actorContextOf, signedInRequest } from '../../plugins/authentication.ts';
import { clearSessionCookie } from '../sign-in/session-cookie.ts';

export function meRoutes(configuration: Configuration): FastifyPluginAsyncZod {
  return async (routes) => {
    routes.get('/', { schema: { response: { 200: currentUserSchema } } }, (request) =>
      getCurrentUser(actorContextOf(request)),
    );

    routes.patch(
      '/preferences',
      { schema: { body: updatePreferencesSchema, response: { 200: currentUserSchema } } },
      (request) => updatePreferences(actorContextOf(request), request.body),
    );

    routes.get(
      '/sessions',
      { schema: { response: { 200: openSessionsSchema } } },
      async (request) => {
        const { context, sessionId } = signedInRequest(request);
        return { items: await listOpenSessions(context, sessionId) };
      },
    );

    routes.delete(
      '/sessions/:sessionId',
      { schema: { params: z.object({ sessionId: z.uuid() }) } },
      async (request, reply) => {
        await endOwnSession(actorContextOf(request), request.params.sessionId);
        return reply.code(204).send();
      },
    );

    routes.post('/sign-out', async (request, reply) => {
      const { context, sessionId } = signedInRequest(request);
      await endOwnSession(context, sessionId);
      clearSessionCookie(reply, configuration);
      return reply.code(204).send();
    });
  };
}
