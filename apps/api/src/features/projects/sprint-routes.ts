/** The sprints of one project: planning, starting, closing, progress and reports. */
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import * as z from 'zod';
import {
  activeSprintSchema,
  closeSprintSchema,
  completedSprintSchema,
  openSprintSchema,
  projectKeyParamsSchema,
  saveSprintSchema,
  sprintParamsSchema,
  sprintProgressSchema,
  sprintReportSchema,
  startSprintSchema,
  updateSprintSchema,
} from '@zensuite/contracts';
import {
  closeSprint,
  createSprint,
  deleteSprint,
  getSprintProgress,
  getSprintReport,
  listActiveSprints,
  listCompletedSprints,
  listOpenSprints,
  startSprint,
  updateSprint,
} from '@zensuite/core';
import { actorContextOf } from '../../plugins/authentication.ts';

const params = sprintParamsSchema;
const listOf = <Item extends z.ZodType>(item: Item) => ({
  200: z.object({ items: z.array(item) }),
});

const readingRoutes: FastifyPluginAsyncZod = async (routes) => {
  routes.get(
    '/',
    { schema: { params: projectKeyParamsSchema, response: listOf(openSprintSchema) } },
    async (request) => ({
      items: await listOpenSprints(actorContextOf(request), request.params.projectKey),
    }),
  );

  routes.get(
    '/completed',
    { schema: { params: projectKeyParamsSchema, response: listOf(completedSprintSchema) } },
    async (request) => ({
      items: await listCompletedSprints(actorContextOf(request), request.params.projectKey),
    }),
  );

  routes.get(
    '/:sprintId/progress',
    { schema: { params, response: { 200: sprintProgressSchema } } },
    (request) => {
      const { projectKey, sprintId } = request.params;
      return getSprintProgress(actorContextOf(request), projectKey, sprintId);
    },
  );

  routes.get(
    '/:sprintId/report',
    { schema: { params, response: { 200: sprintReportSchema } } },
    (request) => {
      const { projectKey, sprintId } = request.params;
      return getSprintReport(actorContextOf(request), projectKey, sprintId);
    },
  );
};

export const projectSprintRoutes: FastifyPluginAsyncZod = async (routes) => {
  await routes.register(readingRoutes);

  routes.post(
    '/',
    {
      schema: {
        params: projectKeyParamsSchema,
        body: saveSprintSchema,
        response: { 200: z.object({ id: z.uuid() }) },
      },
    },
    (request) => createSprint(actorContextOf(request), request.params.projectKey, request.body),
  );

  routes.patch(
    '/:sprintId',
    { schema: { params, body: updateSprintSchema } },
    async (request, reply) => {
      const { projectKey, sprintId } = request.params;
      await updateSprint(actorContextOf(request), projectKey, sprintId, request.body);
      return reply.code(204).send();
    },
  );

  routes.delete('/:sprintId', { schema: { params } }, async (request, reply) => {
    const { projectKey, sprintId } = request.params;
    await deleteSprint(actorContextOf(request), projectKey, sprintId);
    return reply.code(204).send();
  });

  routes.post(
    '/:sprintId/start',
    { schema: { params, body: startSprintSchema } },
    async (request, reply) => {
      const { projectKey, sprintId } = request.params;
      await startSprint(actorContextOf(request), projectKey, sprintId, request.body);
      return reply.code(204).send();
    },
  );

  routes.post(
    '/:sprintId/close',
    { schema: { params, body: closeSprintSchema } },
    async (request, reply) => {
      const { projectKey, sprintId } = request.params;
      await closeSprint(actorContextOf(request), projectKey, sprintId, request.body);
      return reply.code(204).send();
    },
  );
};

/** Across projects, for the home page. */
export const activeSprintRoutes: FastifyPluginAsyncZod = async (routes) => {
  routes.get('/', { schema: { response: listOf(activeSprintSchema) } }, async (request) => ({
    items: await listActiveSprints(actorContextOf(request)),
  }));
};
