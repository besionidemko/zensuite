/** Connects live messages to open browsers for as long as the server runs. */
import websocket from '@fastify/websocket';
import type { FastifyInstance } from 'fastify';
import { createPublisher, subscribeToMessages } from '@zensuite/integrations/live';
import type { ServerDependencies } from '../../server-dependencies.ts';
import { LiveConnections } from './live-connections.ts';

/** Browsers never send anything, so even a small message is a mistake or an attack. */
const MAXIMUM_MESSAGE_BYTES = 1024;

export async function registerLive(
  server: FastifyInstance,
  { database, redis }: ServerDependencies,
) {
  const connections = new LiveConnections(database);
  const unsubscribe = await subscribeToMessages(
    redis,
    (message) => {
      connections.receive(message);
    },
    server.log,
  );
  server.addHook('preClose', async () => {
    unsubscribe();
    connections.close();
  });
  await server.register(websocket, { options: { maxPayload: MAXIMUM_MESSAGE_BYTES } });
  return { connections, publish: createPublisher(redis, server.log) };
}
