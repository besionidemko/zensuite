/** The audit log, for people allowed to read it. */
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { auditPageSchema, auditQuerySchema } from '@zensuite/contracts';
import { listAuditEvents } from '@zensuite/core';
import { actorContextOf } from '../../plugins/authentication.ts';

export const auditRoutes: FastifyPluginAsyncZod = async (routes) => {
  routes.get(
    '/',
    { schema: { querystring: auditQuerySchema, response: { 200: auditPageSchema } } },
    (request) => listAuditEvents(actorContextOf(request), request.query),
  );
};
