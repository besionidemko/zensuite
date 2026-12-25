/** Holds one connection to the server for live changes and opens it again when it breaks. */
import type { LiveEvent } from '@zensuite/contracts';

const FIRST_DELAY = 1000;
const LONGEST_DELAY = 30_000;
/** Sent by the server when the session behind the connection has ended. */
const SESSION_ENDED_CODE = 4401;

type LiveHandlers = {
  onEvent: (event: LiveEvent) => void;
  /** Changes may have been missed while the connection was down. */
  onReconnected: () => void;
  onSessionEnded: () => void;
};

function liveAddress() {
  const address = new URL('/api/live', window.location.href);
  address.protocol = address.protocol === 'https:' ? 'wss:' : 'ws:';
  return address;
}

/** After a restart of the server, browsers come back spread out rather than all at once. */
function delayBeforeAttempt(failedAttempts: number) {
  const delay = Math.min(LONGEST_DELAY, FIRST_DELAY * 2 ** failedAttempts);
  return delay / 2 + Math.random() * (delay / 2);
}

export function openLiveConnection({ onEvent, onReconnected, onSessionEnded }: LiveHandlers) {
  let socket: WebSocket | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let failedAttempts = 0;
  let wasConnected = false;

  function receive(message: MessageEvent<string>) {
    // The server is the only source of these messages, and it builds them from the same types.
    const event = JSON.parse(message.data) as LiveEvent | { type: 'ready' };
    if (event.type !== 'ready') {
      onEvent(event);
      return;
    }
    failedAttempts = 0;
    if (wasConnected) onReconnected();
    wasConnected = true;
  }

  function connect() {
    clearTimeout(timer);
    socket = new WebSocket(liveAddress());
    socket.addEventListener('message', receive);
    socket.addEventListener('close', ({ code }) => {
      socket = undefined;
      if (code === SESSION_ENDED_CODE) {
        onSessionEnded();
        return;
      }
      timer = setTimeout(connect, delayBeforeAttempt(failedAttempts));
      failedAttempts += 1;
    });
  }

  function connectNow() {
    if (!socket) connect();
  }

  window.addEventListener('online', connectNow);
  connect();

  return () => {
    window.removeEventListener('online', connectNow);
    clearTimeout(timer);
    socket?.removeEventListener('message', receive);
    const closing = socket;
    // Closing on purpose must not start the wait for a new connection.
    closing?.addEventListener('close', () => clearTimeout(timer));
    closing?.close();
  };
}
