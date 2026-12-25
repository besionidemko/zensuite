/** A project's members, workflow, labels, components and milestones. */
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import {
  projectDetailSchema,
  projectKeyParamsSchema,
  projectMemberParamsSchema,
  saveComponentsSchema,
  saveLabelsSchema,
  saveMilestonesSchema,
  saveWorkflowSchema,
  setMemberRoleSchema,
} from '@zensuite/contracts';
import {
  removeMember,
  saveComponents,
  saveLabels,
  saveMilestones,
  saveWorkflow,
  setMemberRole,
} from '@zensuite/core';
import { actorContextOf } from '../../plugins/authentication.ts';

const params = projectKeyParamsSchema;
const response = { 200: projectDetailSchema };

export const projectSettingsRoutes: FastifyPluginAsyncZod = async (routes) => {
  routes.put(
    '/members/:userId',
    { schema: { params: projectMemberParamsSchema, body: setMemberRoleSchema, response } },
    (request) => {
      const { projectKey, userId } = request.params;
      return setMemberRole(actorContextOf(request), projectKey, {
        userId,
        role: request.body.role,
      });
    },
  );

  routes.delete(
    '/members/:userId',
    { schema: { params: projectMemberParamsSchema } },
    async (request, reply) => {
      const { projectKey, userId } = request.params;
      await removeMember(actorContextOf(request), projectKey, userId);
      return reply.code(204).send();
    },
  );

  routes.put('/workflow', { schema: { params, body: saveWorkflowSchema, response } }, (request) =>
    saveWorkflow(actorContextOf(request), request.params.projectKey, request.body),
  );

  routes.put('/labels', { schema: { params, body: saveLabelsSchema, response } }, (request) =>
    saveLabels(actorContextOf(request), request.params.projectKey, request.body),
  );

  routes.put(
    '/components',
    { schema: { params, body: saveComponentsSchema, response } },
    (request) => saveComponents(actorContextOf(request), request.params.projectKey, request.body),
  );

  routes.put(
    '/milestones',
    { schema: { params, body: saveMilestonesSchema, response } },
    (request) => saveMilestones(actorContextOf(request), request.params.projectKey, request.body),
  );
};
