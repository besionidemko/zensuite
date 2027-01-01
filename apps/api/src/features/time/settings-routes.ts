/** The company's rules for time, its holiday calendars and everyone's working hours. */
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import {
  holidayCalendarParamsSchema,
  holidayCalendarSchema,
  holidayCalendarsSchema,
  peopleQuerySchema,
  personSchedulesPageSchema,
  saveHolidayCalendarSchema,
  saveTimeSettingsSchema,
  scheduleParamsSchema,
  timeSettingsSchema,
  updateHolidayCalendarSchema,
  workScheduleSchema,
} from '@zensuite/contracts';
import {
  createHolidayCalendar,
  deleteHolidayCalendar,
  getTimeSettings,
  listHolidayCalendars,
  listWorkSchedules,
  saveTimeSettings,
  saveWorkSchedule,
  updateHolidayCalendar,
} from '@zensuite/core';
import { actorContextOf } from '../../plugins/authentication.ts';

const calendarRoutes: FastifyPluginAsyncZod = async (routes) => {
  const params = holidayCalendarParamsSchema;
  const response = { 200: holidayCalendarSchema };

  routes.get('/', { schema: { response: { 200: holidayCalendarsSchema } } }, async (request) => ({
    items: await listHolidayCalendars(actorContextOf(request)),
  }));

  routes.post('/', { schema: { body: saveHolidayCalendarSchema, response } }, (request) =>
    createHolidayCalendar(actorContextOf(request), request.body),
  );

  routes.put(
    '/:calendarId',
    { schema: { params, body: updateHolidayCalendarSchema, response } },
    (request) =>
      updateHolidayCalendar(actorContextOf(request), request.params.calendarId, request.body),
  );

  routes.delete('/:calendarId', { schema: { params } }, async (request, reply) => {
    await deleteHolidayCalendar(actorContextOf(request), request.params.calendarId);
    return reply.code(204).send();
  });
};

export const timeSettingsRoutes: FastifyPluginAsyncZod = async (routes) => {
  const response = { 200: timeSettingsSchema };
  await routes.register(calendarRoutes, { prefix: '/holiday-calendars' });

  routes.get('/', { schema: { response } }, (request) => getTimeSettings(actorContextOf(request)));

  routes.put('/', { schema: { body: saveTimeSettingsSchema, response } }, (request) =>
    saveTimeSettings(actorContextOf(request), request.body),
  );

  routes.get(
    '/schedules',
    { schema: { querystring: peopleQuerySchema, response: { 200: personSchedulesPageSchema } } },
    (request) => listWorkSchedules(actorContextOf(request), request.query),
  );

  routes.put(
    '/schedules/:personId',
    { schema: { params: scheduleParamsSchema, body: workScheduleSchema } },
    async (request, reply) => {
      await saveWorkSchedule(actorContextOf(request), request.params.personId, request.body);
      return reply.code(204).send();
    },
  );
};
