/** Tests how the live connection survives restarts and stops when the session ends. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openLiveConnection } from '../src/features/live/live-connection.ts';

const LONGEST_FIRST_DELAY = 1000;
const LONGEST_DELAY = 30_000;

class FakeSocket extends EventTarget {
  static opened: FakeSocket[] = [];
  constructor(readonly address: URL) {
    super();
    FakeSocket.opened.push(this);
  }
  receive(message: object) {
    this.dispatchEvent(new MessageEvent('message', { data: JSON.stringify(message) }));
  }
  close(code = 1000) {
    this.dispatchEvent(Object.assign(new Event('close'), { code }));
  }
}

const handlers = { onEvent: vi.fn(), onReconnected: vi.fn(), onSessionEnded: vi.fn() };
const latest = () => {
  const socket = FakeSocket.opened.at(-1);
  if (!socket) throw new Error('No connection was opened');
  return socket;
};
let closeConnection: () => void;

beforeEach(() => {
  vi.useFakeTimers();
  FakeSocket.opened = [];
  const page = Object.assign(new EventTarget(), { location: { href: 'https://zen.example/a' } });
  vi.stubGlobal('window', page);
  vi.stubGlobal('WebSocket', FakeSocket);
  closeConnection = openLiveConnection(handlers);
});

afterEach(() => {
  closeConnection();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('openLiveConnection', () => {
  it('connects securely and passes changes on', () => {
    expect(latest().address.href).toBe('wss://zen.example/api/live');
    latest().receive({ type: 'ready' });
    latest().receive({ type: 'notifications.changed' });
    expect(handlers.onEvent).toHaveBeenCalledWith({ type: 'notifications.changed' });
    expect(handlers.onReconnected).not.toHaveBeenCalled();
  });

  it('connects again after a break and reports that changes may be missing', () => {
    latest().receive({ type: 'ready' });
    latest().close(1006);
    vi.advanceTimersByTime(LONGEST_FIRST_DELAY);
    expect(FakeSocket.opened).toHaveLength(2);
    latest().receive({ type: 'ready' });
    expect(handlers.onReconnected).toHaveBeenCalledOnce();
  });

  it('waits longer after every failure, up to half a minute', () => {
    for (let attempt = 0; attempt < 8; attempt += 1) {
      latest().close(1006);
      vi.advanceTimersByTime(LONGEST_DELAY);
      expect(FakeSocket.opened).toHaveLength(attempt + 2);
    }
    latest().close(1006);
    vi.advanceTimersByTime(LONGEST_DELAY / 2 - 1);
    expect(FakeSocket.opened).toHaveLength(9);
  });

  it('connects at once when the network returns', () => {
    latest().close(1006);
    window.dispatchEvent(new Event('online'));
    expect(FakeSocket.opened).toHaveLength(2);
    vi.advanceTimersByTime(LONGEST_DELAY);
    expect(FakeSocket.opened).toHaveLength(2);
  });

  it('stops when the session has ended', () => {
    latest().close(4401);
    vi.advanceTimersByTime(LONGEST_DELAY);
    expect(handlers.onSessionEnded).toHaveBeenCalledOnce();
    expect(FakeSocket.opened).toHaveLength(1);
  });

  it('stays closed when the page no longer needs it', () => {
    closeConnection();
    vi.advanceTimersByTime(LONGEST_DELAY);
    expect(FakeSocket.opened).toHaveLength(1);
  });
});
