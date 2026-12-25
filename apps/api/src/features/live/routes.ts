/** The WebSocket through which open browsers hear about changes. It accepts no commands. */
import type { FastifyPluginAsync } from 'fastify';
import { DomainError } from '@zensuite/core';
import type { Configuration } from '../../configuration.ts';
import { signedInRequest } from '../../plugins/authentication.ts';
import { readSessionToken } from '../sign-in/session-cookie.ts';
import type { LiveConnections } from './live-connections.ts';

export function liveRoutes(
  configuration: Configuration,
  connections: LiveConnections,
): FastifyPluginAsync {
  return async (routes) => {
    routes.get(
      '/',
      {
        websocket: true,
        schema: { hide: true },
        // Browsers let any website open a WebSocket with the person's cookies, so check who asks.
        onRequest: async (request) => {
          if (request.headers.origin !== configuration.publicOrigin) {
            throw new DomainError('untrusted_origin', 'This request did not come from ZenSuite.');
          }
        },
      },
      (socket, request) => {
        const token = readSessionToken(request, configuration);
        if (token)
          void connections.add(socket, token, signedInRequest(request).context.actor.userId);
      },
    );
  };
}
