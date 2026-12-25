/** Every open browser on this copy of the API, and what each of them may hear about. */
import type { WebSocket } from '@fastify/websocket';
import type { LiveAudience, LiveMessage } from '@zensuite/contracts';
import { findVisibleProjectIds, readSession } from '@zensuite/core';
import type { Database } from '@zensuite/db';

const CHECK_INTERVAL = 30_000;
/** A browser this far behind is better off connecting again. */
const MAXIMUM_WAITING_BYTES = 1024 * 1024;
/** Tells the web app not to connect again until the person has signed in. */
export const SESSION_ENDED_CODE = 4401;

type Connection = {
  socket: WebSocket;
  token: string;
  userId: string;
  /** Nothing means every project. */
  projectIds: Set<string> | undefined;
  isResponding: boolean;
};

const mayHear = ({ userId, projectIds }: Connection, audience: LiveAudience) =>
  'userId' in audience
    ? audience.userId === userId
    : projectIds === undefined || projectIds.has(audience.projectId);

export class LiveConnections {
  readonly #connections = new Set<Connection>();
  readonly #database: Database;
  readonly #timer: NodeJS.Timeout;

  constructor(database: Database) {
    this.#database = database;
    this.#timer = setInterval(() => {
      for (const connection of this.#connections) void this.#check(connection);
    }, CHECK_INTERVAL);
    this.#timer.unref();
  }

  async add(socket: WebSocket, token: string, userId: string) {
    const connection: Connection = {
      socket,
      token,
      userId,
      // Hears about nothing until the lines below have found out what this person may see.
      projectIds: new Set(),
      isResponding: true,
    };
    socket.on('pong', () => {
      connection.isResponding = true;
    });
    socket.on('close', () => this.#connections.delete(connection));
    // A broken connection also closes, which is handled above.
    socket.on('error', () => socket.terminate());
    this.#connections.add(connection);
    await this.#refresh(connection);
    socket.send(JSON.stringify({ type: 'ready' }));
  }

  receive(message: LiveMessage) {
    if ('accessChangedFor' in message) {
      for (const connection of this.#connections) {
        if (connection.userId === message.accessChangedFor) void this.#refresh(connection);
      }
      return;
    }
    const text = JSON.stringify(message.event);
    for (const connection of this.#connections) {
      if (!mayHear(connection, message.audience)) continue;
      if (connection.socket.bufferedAmount > MAXIMUM_WAITING_BYTES) connection.socket.terminate();
      else connection.socket.send(text);
    }
  }

  close() {
    clearInterval(this.#timer);
    for (const { socket } of this.#connections) socket.terminate();
  }

  /** Reads the session and visible projects again, and ends the connection with the session. */
  async #refresh(connection: Connection) {
    try {
      const session = await readSession(this.#database, connection.token);
      if (!session) {
        connection.socket.close(SESSION_ENDED_CODE);
        return;
      }
      connection.projectIds = await findVisibleProjectIds(this.#database, session.actor);
    } catch {
      // Without an answer from the database, nobody may keep listening. The browser reconnects.
      connection.socket.terminate();
    }
  }

  async #check(connection: Connection) {
    if (!connection.isResponding) {
      connection.socket.terminate();
      return;
    }
    connection.isResponding = false;
    connection.socket.ping();
    await this.#refresh(connection);
  }
}
