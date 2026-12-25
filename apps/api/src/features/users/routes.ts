/** Account administration: roles, status and sessions of other people. */
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import * as z from 'zod';
import {
  changeRolesSchema,
  changeStatusSchema,
  managedUserSchema,
  managedUsersPageSchema,
  managedUsersQuerySchema,
} from '@zensuite/contracts';
import { changeRoles, changeStatus, endAllSessionsOfUser, listManagedUsers } from '@zensuite/core';
import { actorContextOf } from '../../plugins/authentication.ts';

const params = z.object({ userId: z.uuid() });

export const usersRoutes: FastifyPluginAsyncZod = async (routes) => {
  routes.get(
    '/',
    {
      schema: { querystring: managedUsersQuerySchema, response: { 200: managedUsersPageSchema } },
    },
    (request) => listManagedUsers(actorContextOf(request), request.query),
  );

  routes.put(
    '/:userId/roles',
    { schema: { params, body: changeRolesSchema, response: { 200: managedUserSchema } } },
    (request) => changeRoles(actorContextOf(request), request.params.userId, request.body),
  );

  routes.put(
    '/:userId/status',
    { schema: { params, body: changeStatusSchema, response: { 200: managedUserSchema } } },
    (request) => changeStatus(actorContextOf(request), request.params.userId, request.body),
  );

  routes.delete('/:userId/sessions', { schema: { params } }, async (request, reply) => {
    await endAllSessionsOfUser(actorContextOf(request), request.params.userId);
    return reply.code(204).send();
  });
};
