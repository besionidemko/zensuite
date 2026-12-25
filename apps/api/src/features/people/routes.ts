/** The company directory. */
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { peoplePageSchema, peopleQuerySchema } from '@zensuite/contracts';
import { listPeople } from '@zensuite/core';
import { actorContextOf } from '../../plugins/authentication.ts';

export const peopleRoutes: FastifyPluginAsyncZod = async (routes) => {
  routes.get(
    '/',
    { schema: { querystring: peopleQuerySchema, response: { 200: peoplePageSchema } } },
    (request) => listPeople(actorContextOf(request), request.query),
  );
};
