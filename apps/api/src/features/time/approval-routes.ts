/** Weeks and corrections that wait for the signed-in person's decision. */
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import {
  approvalsSchema,
  approvedTimesheetsSchema,
  approveTimesheetsSchema,
  correctionParamsSchema,
  decideCorrectionSchema,
  rejectTimesheetSchema,
  timesheetParamsSchema,
} from '@zensuite/contracts';
import {
  approveTimesheets,
  decideCorrection,
  listApprovals,
  rejectTimesheet,
} from '@zensuite/core';
import { actorContextOf } from '../../plugins/authentication.ts';

export const approvalRoutes: FastifyPluginAsyncZod = async (routes) => {
  routes.get('/', { schema: { response: { 200: approvalsSchema } } }, (request) =>
    listApprovals(actorContextOf(request)),
  );

  routes.post(
    '/timesheets/approve',
    { schema: { body: approveTimesheetsSchema, response: { 200: approvedTimesheetsSchema } } },
    (request) => approveTimesheets(actorContextOf(request), request.body),
  );

  routes.post(
    '/timesheets/:timesheetId/reject',
    { schema: { params: timesheetParamsSchema, body: rejectTimesheetSchema } },
    async (request, reply) => {
      await rejectTimesheet(actorContextOf(request), request.params.timesheetId, request.body);
      return reply.code(204).send();
    },
  );

  routes.post(
    '/corrections/:correctionId/decide',
    { schema: { params: correctionParamsSchema, body: decideCorrectionSchema } },
    async (request, reply) => {
      await decideCorrection(actorContextOf(request), request.params.correctionId, request.body);
      return reply.code(204).send();
    },
  );
};
