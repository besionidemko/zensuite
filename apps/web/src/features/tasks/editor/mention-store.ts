/** The open list of colleagues to mention. The editor writes to it and React draws it. */
import type { PersonReference } from '@zensuite/contracts';
import { createMentionExtension, type MentionRequest } from './mention-extension.ts';

type MentionState = { request: MentionRequest | undefined; activeIndex: number };

const stepOfKey: Partial<Record<string, number>> = { ArrowDown: 1, ArrowUp: -1 };

export function createMentionStore() {
  let people: readonly PersonReference[] = [];
  let state: MentionState = { request: undefined, activeIndex: 0 };
  const listeners = new Set<() => void>();

  function update(next: Partial<MentionState>) {
    state = { ...state, ...next };
    for (const listener of listeners) listener();
  }

  function handleKey({ key }: KeyboardEvent) {
    const { request, activeIndex } = state;
    const person = request?.people[activeIndex];
    if (!request || !person) return false;
    const step = stepOfKey[key];
    if (step) {
      const count = request.people.length;
      update({ activeIndex: (activeIndex + step + count) % count });
      return true;
    }
    if (key !== 'Enter' && key !== 'Tab') return false;
    request.choose(person);
    return true;
  }

  return {
    extension: createMentionExtension(() => people, {
      onRequest: (request) => update({ request, activeIndex: 0 }),
      onKeyDown: handleKey,
    }),
    setPeople: (next: readonly PersonReference[]) => {
      people = next;
    },
    read: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
