/** Tasks by key, tasks across projects, and changes to many tasks at once. */
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import type { FileStorage } from '@zensuite/contracts';
import {
  bulkDeleteResultSchema,
  bulkDeleteSchema,
  bulkRestoreSchema,
  bulkResultSchema,
  bulkUpdateSchema,
  moveTaskSchema,
  moveToProjectSchema,
  taskDetailSchema,
  taskKeyParamsSchema,
  taskListQuerySchema,
  tasksPageSchema,
  taskSummarySchema,
  updateTaskSchema,
} from '@zensuite/contracts';
import {
  getTask,
  listTasks,
  moveTask,
  moveToProject,
  restoreTasks,
  trashTasks,
  updateTask,
  updateTasks,
} from '@zensuite/core';
import { actorContextOf } from '../../plugins/authentication.ts';
import { attachmentRoutes } from './attachment-routes.ts';
import { commentRoutes } from './comment-routes.ts';
import { taskPartRoutes } from './task-part-routes.ts';

const params = taskKeyParamsSchema;
const response = { 200: taskSummarySchema };

export function taskRoutes(storage: FileStorage): FastifyPluginAsyncZod {
  return async (routes) => {
    await routes.register(taskPartRoutes, { prefix: '/:taskKey' });
    await routes.register(commentRoutes, { prefix: '/:taskKey/comments' });
    await routes.register(attachmentRoutes(storage), { prefix: '/:taskKey/attachments' });

    routes.get(
      '/',
      { schema: { querystring: taskListQuerySchema, response: { 200: tasksPageSchema } } },
      (request) => listTasks(actorContextOf(request), request.query),
    );

    routes.post(
      '/bulk-update',
      { schema: { body: bulkUpdateSchema, response: { 200: bulkResultSchema } } },
      (request) => updateTasks(actorContextOf(request), request.body),
    );

    routes.post(
      '/bulk-delete',
      { schema: { body: bulkDeleteSchema, response: { 200: bulkDeleteResultSchema } } },
      (request) => trashTasks(actorContextOf(request), request.body.tasks),
    );

    routes.post(
      '/bulk-restore',
      { schema: { body: bulkRestoreSchema } },
      async (request, reply) => {
        await restoreTasks(actorContextOf(request), request.body.taskKeys);
        return reply.code(204).send();
      },
    );

    routes.get(
      '/:taskKey',
      { schema: { params, response: { 200: taskDetailSchema } } },
      (request) => getTask(actorContextOf(request), request.params.taskKey),
    );

    routes.patch('/:taskKey', { schema: { params, body: updateTaskSchema, response } }, (request) =>
      updateTask(actorContextOf(request), request.params.taskKey, request.body),
    );

    routes.post(
      '/:taskKey/move',
      { schema: { params, body: moveTaskSchema, response } },
      (request) => moveTask(actorContextOf(request), request.params.taskKey, request.body),
    );

    routes.post(
      '/:taskKey/move-to-project',
      { schema: { params, body: moveToProjectSchema, response } },
      (request) => moveToProject(actorContextOf(request), request.params.taskKey, request.body),
    );
  };
}
