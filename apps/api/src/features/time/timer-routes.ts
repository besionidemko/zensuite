/** The one running timer of the signed-in person. */
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import {
  startTimerSchema,
  stopTimerSchema,
  timerStateSchema,
  updateTimerSchema,
} from '@zensuite/contracts';
import { discardTimer, getTimer, startTimer, stopTimer, updateTimer } from '@zensuite/core';
import { actorContextOf } from '../../plugins/authentication.ts';

const response = { 200: timerStateSchema };

export const timerRoutes: FastifyPluginAsyncZod = async (routes) => {
  routes.get('/', { schema: { response } }, (request) => getTimer(actorContextOf(request)));

  /** Ends the timer that was running, and says so in the answer. */
  routes.post('/', { schema: { body: startTimerSchema, response } }, (request) =>
    startTimer(actorContextOf(request), request.body),
  );

  routes.patch('/', { schema: { body: updateTimerSchema, response } }, (request) =>
    updateTimer(actorContextOf(request), request.body),
  );

  routes.post('/stop', { schema: { body: stopTimerSchema, response } }, (request) =>
    stopTimer(actorContextOf(request), request.body),
  );

  routes.delete('/', { schema: { response } }, (request) => discardTimer(actorContextOf(request)));
};
