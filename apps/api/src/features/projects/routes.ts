/** Projects: the list, creating, reading, changing and the trash. */
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import * as z from 'zod';
import {
  createProjectSchema,
  projectDetailSchema,
  projectKeyParamsSchema,
  projectSummarySchema,
  trashedProjectSchema,
  updateProjectSchema,
} from '@zensuite/contracts';
import {
  createProject,
  deleteProject,
  getProject,
  listProjects,
  listTrashedProjects,
  restoreProject,
  updateProject,
} from '@zensuite/core';
import { actorContextOf } from '../../plugins/authentication.ts';
import { projectSettingsRoutes } from './settings-routes.ts';
import { projectSprintRoutes } from './sprint-routes.ts';
import { projectTaskRoutes } from './task-routes.ts';

const params = projectKeyParamsSchema;
const response = { 200: projectDetailSchema };

export const projectRoutes: FastifyPluginAsyncZod = async (routes) => {
  await routes.register(projectSettingsRoutes, { prefix: '/:projectKey' });
  await routes.register(projectSprintRoutes, { prefix: '/:projectKey/sprints' });
  await routes.register(projectTaskRoutes, { prefix: '/:projectKey' });

  routes.get(
    '/',
    { schema: { response: { 200: z.object({ items: z.array(projectSummarySchema) }) } } },
    async (request) => ({ items: await listProjects(actorContextOf(request)) }),
  );

  routes.post('/', { schema: { body: createProjectSchema, response } }, (request) =>
    createProject(actorContextOf(request), request.body),
  );

  routes.get('/:projectKey', { schema: { params, response } }, (request) =>
    getProject(actorContextOf(request), request.params.projectKey),
  );

  routes.patch(
    '/:projectKey',
    { schema: { params, body: updateProjectSchema, response } },
    (request) => updateProject(actorContextOf(request), request.params.projectKey, request.body),
  );

  routes.delete('/:projectKey', { schema: { params } }, async (request, reply) => {
    await deleteProject(actorContextOf(request), request.params.projectKey);
    return reply.code(204).send();
  });

  routes.post('/:projectKey/restore', { schema: { params } }, async (request, reply) => {
    await restoreProject(actorContextOf(request), request.params.projectKey);
    return reply.code(204).send();
  });
};

export const trashedProjectRoutes: FastifyPluginAsyncZod = async (routes) => {
  routes.get(
    '/',
    { schema: { response: { 200: z.object({ items: z.array(trashedProjectSchema) }) } } },
    async (request) => ({ items: await listTrashedProjects(actorContextOf(request)) }),
  );
};
