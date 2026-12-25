/** Files on a task. The files themselves travel between the browser and the storage directly. */
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import * as z from 'zod';
import {
  attachmentUploadSchema,
  createAttachmentSchema,
  taskKeyParamsSchema,
  type FileStorage,
} from '@zensuite/contracts';
import {
  completeAttachment,
  createAttachment,
  createAttachmentDownload,
  removeAttachment,
} from '@zensuite/core';
import { actorContextOf } from '../../plugins/authentication.ts';

const params = taskKeyParamsSchema;
const attachmentParams = params.extend({ attachmentId: z.uuid() });

export function attachmentRoutes(storage: FileStorage): FastifyPluginAsyncZod {
  return async (routes) => {
    routes.post(
      '/',
      {
        schema: { params, body: createAttachmentSchema, response: { 200: attachmentUploadSchema } },
      },
      (request) =>
        createAttachment(actorContextOf(request), storage, request.params.taskKey, request.body),
    );

    routes.post(
      '/:attachmentId/complete',
      { schema: { params: attachmentParams } },
      async (request, reply) => {
        await completeAttachment(actorContextOf(request), storage, request.params);
        return reply.code(204).send();
      },
    );

    /** Leads to an address that works for a few minutes, so it is safe to use as a link. */
    routes.get(
      '/:attachmentId/content',
      { schema: { params: attachmentParams } },
      async (request, reply) =>
        reply.redirect(
          await createAttachmentDownload(actorContextOf(request), storage, request.params),
        ),
    );

    routes.delete(
      '/:attachmentId',
      { schema: { params: attachmentParams } },
      async (request, reply) => {
        await removeAttachment(actorContextOf(request), storage, request.params);
        return reply.code(204).send();
      },
    );
  };
}
