/** Comments on a task and the reactions to them. */
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import * as z from 'zod';
import {
  commentSchema,
  commentsPageSchema,
  pageQuerySchema,
  reactionNames,
  saveCommentSchema,
  taskKeyParamsSchema,
} from '@zensuite/contracts';
import {
  addComment,
  editComment,
  listComments,
  setCommentDeleted,
  setReaction,
} from '@zensuite/core';
import { actorContextOf } from '../../plugins/authentication.ts';

const params = taskKeyParamsSchema;
const commentParams = params.extend({ commentId: z.uuid() });
const reactionParams = commentParams.extend({ name: z.enum(reactionNames) });

export const commentRoutes: FastifyPluginAsyncZod = async (routes) => {
  routes.get(
    '/',
    { schema: { params, querystring: pageQuerySchema, response: { 200: commentsPageSchema } } },
    (request) => listComments(actorContextOf(request), request.params.taskKey, request.query),
  );

  routes.post(
    '/',
    { schema: { params, body: saveCommentSchema, response: { 200: commentSchema } } },
    (request) => addComment(actorContextOf(request), request.params.taskKey, request.body.body),
  );

  routes.patch(
    '/:commentId',
    {
      schema: { params: commentParams, body: saveCommentSchema, response: { 200: commentSchema } },
    },
    (request) => editComment(actorContextOf(request), request.params, request.body.body),
  );

  routes.delete('/:commentId', { schema: { params: commentParams } }, async (request, reply) => {
    await setCommentDeleted(actorContextOf(request), request.params, true);
    return reply.code(204).send();
  });

  routes.post(
    '/:commentId/restore',
    { schema: { params: commentParams } },
    async (request, reply) => {
      await setCommentDeleted(actorContextOf(request), request.params, false);
      return reply.code(204).send();
    },
  );

  routes.put(
    '/:commentId/reactions/:name',
    { schema: { params: reactionParams } },
    async (request, reply) => {
      const { name } = request.params;
      await setReaction(actorContextOf(request), request.params, { name, isOn: true });
      return reply.code(204).send();
    },
  );

  routes.delete(
    '/:commentId/reactions/:name',
    { schema: { params: reactionParams } },
    async (request, reply) => {
      const { name } = request.params;
      await setReaction(actorContextOf(request), request.params, { name, isOn: false });
      return reply.code(204).send();
    },
  );
};
