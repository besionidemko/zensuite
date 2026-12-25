/** The signed-in person's notifications. */
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { markReadSchema, notificationsPageSchema, pageQuerySchema } from '@zensuite/contracts';
import { listNotifications, markNotificationsRead } from '@zensuite/core';
import { actorContextOf } from '../../plugins/authentication.ts';

export const notificationRoutes: FastifyPluginAsyncZod = async (routes) => {
  routes.get(
    '/',
    { schema: { querystring: pageQuerySchema, response: { 200: notificationsPageSchema } } },
    (request) => listNotifications(actorContextOf(request), request.query),
  );

  routes.post('/read', { schema: { body: markReadSchema } }, async (request, reply) => {
    await markNotificationsRead(actorContextOf(request), request.body.ids);
    return reply.code(204).send();
  });
};
