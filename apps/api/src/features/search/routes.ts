/** Search across everything the signed-in person may see. */
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { searchQuerySchema, searchResultsSchema } from '@zensuite/contracts';
import { searchEverything } from '@zensuite/core';
import { actorContextOf } from '../../plugins/authentication.ts';

export const searchRoutes: FastifyPluginAsyncZod = async (routes) => {
  routes.get(
    '/',
    { schema: { querystring: searchQuerySchema, response: { 200: searchResultsSchema } } },
    (request) => searchEverything(actorContextOf(request), request.query.text),
  );
};
