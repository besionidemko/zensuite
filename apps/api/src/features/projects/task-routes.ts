/** The tasks of one project in each of its views, its saved views and its trash. */
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import * as z from 'zod';
import {
  createSavedViewSchema,
  createTaskSchema,
  projectKeyParamsSchema,
  savedViewSchema,
  scheduledTasksQuerySchema,
  taskCollectionSchema,
  taskFiltersSchema,
  taskListQuerySchema,
  tasksPageSchema,
  taskSummarySchema,
  trashedTaskSchema,
} from '@zensuite/contracts';
import {
  createSavedView,
  createTask,
  listBoardTasks,
  listProjectTasks,
  listSavedViews,
  listScheduledTasks,
  listTrashedTasks,
  removeSavedView,
} from '@zensuite/core';
import { actorContextOf } from '../../plugins/authentication.ts';

const params = projectKeyParamsSchema;
const viewParams = params.extend({ viewId: z.uuid() });

export const projectTaskRoutes: FastifyPluginAsyncZod = async (routes) => {
  routes.get(
    '/tasks',
    { schema: { params, querystring: taskListQuerySchema, response: { 200: tasksPageSchema } } },
    (request) =>
      listProjectTasks(actorContextOf(request), request.params.projectKey, request.query),
  );

  routes.post(
    '/tasks',
    { schema: { params, body: createTaskSchema, response: { 200: taskSummarySchema } } },
    (request) => createTask(actorContextOf(request), request.params.projectKey, request.body),
  );

  routes.get(
    '/board',
    { schema: { params, querystring: taskFiltersSchema, response: { 200: taskCollectionSchema } } },
    (request) => listBoardTasks(actorContextOf(request), request.params.projectKey, request.query),
  );

  routes.get(
    '/schedule',
    {
      schema: {
        params,
        querystring: scheduledTasksQuerySchema,
        response: { 200: taskCollectionSchema },
      },
    },
    (request) =>
      listScheduledTasks(actorContextOf(request), request.params.projectKey, request.query),
  );

  routes.get(
    '/trash',
    { schema: { params, response: { 200: z.object({ items: z.array(trashedTaskSchema) }) } } },
    async (request) => ({
      items: await listTrashedTasks(actorContextOf(request), request.params.projectKey),
    }),
  );

  routes.get(
    '/views',
    { schema: { params, response: { 200: z.object({ items: z.array(savedViewSchema) }) } } },
    async (request) => ({
      items: await listSavedViews(actorContextOf(request), request.params.projectKey),
    }),
  );

  routes.post(
    '/views',
    { schema: { params, body: createSavedViewSchema } },
    async (request, reply) => {
      await createSavedView(actorContextOf(request), request.params.projectKey, request.body);
      return reply.code(204).send();
    },
  );

  routes.delete('/views/:viewId', { schema: { params: viewParams } }, async (request, reply) => {
    const { projectKey, viewId } = request.params;
    await removeSavedView(actorContextOf(request), projectKey, viewId);
    return reply.code(204).send();
  });
};
