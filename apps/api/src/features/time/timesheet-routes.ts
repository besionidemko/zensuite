/** Recorded time and the weeks it belongs to. */
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import {
  createTimeEntrySchema,
  personTimesheetParamsSchema,
  requestCorrectionSchema,
  setCellSchema,
  submitTimesheetSchema,
  timeEntryParamsSchema,
  timesheetQuerySchema,
  timesheetSchema,
  updateTimeEntrySchema,
} from '@zensuite/contracts';
import {
  createTimeEntry,
  deleteTimeEntry,
  readOwnTimesheet,
  readTimesheet,
  requestCorrection,
  setCell,
  submitTimesheet,
  updateTimeEntry,
} from '@zensuite/core';
import { actorContextOf } from '../../plugins/authentication.ts';

/** Every change answers with the week as it is now, so the screen never guesses. */
const response = { 200: timesheetSchema };

export const timeEntryRoutes: FastifyPluginAsyncZod = async (routes) => {
  routes.post('/', { schema: { body: createTimeEntrySchema, response } }, (request) =>
    createTimeEntry(actorContextOf(request), request.body),
  );

  routes.patch(
    '/:entryId',
    { schema: { params: timeEntryParamsSchema, body: updateTimeEntrySchema, response } },
    (request) => updateTimeEntry(actorContextOf(request), request.params.entryId, request.body),
  );

  routes.delete('/:entryId', { schema: { params: timeEntryParamsSchema, response } }, (request) =>
    deleteTimeEntry(actorContextOf(request), request.params.entryId),
  );
};

export const timesheetRoutes: FastifyPluginAsyncZod = async (routes) => {
  routes.get('/own', { schema: { querystring: timesheetQuerySchema, response } }, (request) =>
    readOwnTimesheet(actorContextOf(request), request.query.day),
  );

  routes.put('/own/cell', { schema: { body: setCellSchema, response } }, (request) =>
    setCell(actorContextOf(request), request.body),
  );

  routes.post('/own/submit', { schema: { body: submitTimesheetSchema, response } }, (request) =>
    submitTimesheet(actorContextOf(request), request.body),
  );

  routes.post(
    '/own/corrections',
    { schema: { body: requestCorrectionSchema, response } },
    (request) => requestCorrection(actorContextOf(request), request.body),
  );

  routes.get(
    '/people/:personId/:day',
    { schema: { params: personTimesheetParamsSchema, response } },
    (request) => {
      const { personId, day } = request.params;
      return readTimesheet(actorContextOf(request), personId, day);
    },
  );
};
