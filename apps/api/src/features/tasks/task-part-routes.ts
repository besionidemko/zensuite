/** Parts of a task: its history, checklist, links to other tasks, and who watches it. */
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import * as z from 'zod';
import {
  activityPageSchema,
  createChecklistItemSchema,
  createRelationSchema,
  pageQuerySchema,
  taskKeyParamsSchema,
  updateChecklistItemSchema,
} from '@zensuite/contracts';
import {
  addChecklistItem,
  addRelation,
  listActivity,
  removeChecklistItem,
  removeRelation,
  setWatching,
  updateChecklistItem,
} from '@zensuite/core';
import { actorContextOf } from '../../plugins/authentication.ts';

const params = taskKeyParamsSchema;
const itemParams = params.extend({ itemId: z.uuid() });
const relationParams = params.extend({ relationId: z.uuid() });

export const taskPartRoutes: FastifyPluginAsyncZod = async (routes) => {
  routes.get(
    '/activity',
    { schema: { params, querystring: pageQuerySchema, response: { 200: activityPageSchema } } },
    (request) => listActivity(actorContextOf(request), request.params.taskKey, request.query),
  );

  routes.post(
    '/checklist',
    { schema: { params, body: createChecklistItemSchema } },
    async (request, reply) => {
      await addChecklistItem(actorContextOf(request), request.params.taskKey, request.body.text);
      return reply.code(204).send();
    },
  );

  routes.patch(
    '/checklist/:itemId',
    { schema: { params: itemParams, body: updateChecklistItemSchema } },
    async (request, reply) => {
      await updateChecklistItem(actorContextOf(request), request.params, request.body);
      return reply.code(204).send();
    },
  );

  routes.delete(
    '/checklist/:itemId',
    { schema: { params: itemParams } },
    async (request, reply) => {
      await removeChecklistItem(actorContextOf(request), request.params);
      return reply.code(204).send();
    },
  );

  routes.post(
    '/relations',
    { schema: { params, body: createRelationSchema } },
    async (request, reply) => {
      await addRelation(actorContextOf(request), request.params.taskKey, request.body);
      return reply.code(204).send();
    },
  );

  routes.delete(
    '/relations/:relationId',
    { schema: { params: relationParams } },
    async (request, reply) => {
      const { taskKey, relationId } = request.params;
      await removeRelation(actorContextOf(request), taskKey, relationId);
      return reply.code(204).send();
    },
  );

  routes.put('/watching', { schema: { params } }, async (request, reply) => {
    await setWatching(actorContextOf(request), request.params.taskKey, true);
    return reply.code(204).send();
  });

  routes.delete('/watching', { schema: { params } }, async (request, reply) => {
    await setWatching(actorContextOf(request), request.params.taskKey, false);
    return reply.code(204).send();
  });
};
