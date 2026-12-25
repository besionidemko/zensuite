/**
 * Sign-in without a password, for local development only. The production
 * build leaves this file out, and a test checks that it did.
 */
import { asc, eq } from 'drizzle-orm';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import * as z from 'zod';
import { startSession } from '@zensuite/core';
import { users } from '@zensuite/db';
import { setSessionCookie } from '../features/sign-in/session-cookie.ts';
import type { ServerDependencies } from '../server-dependencies.ts';

const personSchema = z.object({
  id: z.uuid(),
  fullName: z.string(),
  jobTitle: z.string().nullable(),
});

export function developmentSignInRoutes({
  configuration,
  database,
}: ServerDependencies): FastifyPluginAsyncZod {
  return async (routes) => {
    routes.get('/people', { schema: { response: { 200: z.array(personSchema) } } }, () =>
      database
        .select({ id: users.id, fullName: users.fullName, jobTitle: users.jobTitle })
        .from(users)
        .where(eq(users.status, 'active'))
        .orderBy(asc(users.createdAt), asc(users.id)),
    );

    routes.post(
      '/sign-in',
      { schema: { body: z.object({ userId: z.uuid() }) } },
      async (request, reply) => {
        const session = await startSession(
          { database, requestId: request.id },
          {
            userId: request.body.userId,
            method: 'development-sign-in',
            userAgent: request.headers['user-agent'],
          },
        );
        setSessionCookie(reply, configuration, session);
        return reply.code(204).send();
      },
    );
  };
}
