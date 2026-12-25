/** Connects an editor to the list of colleagues that opens when someone types @. */
import { useEffect, useState, useSyncExternalStore } from 'react';
import type { PersonReference } from '@zensuite/contracts';
import { createMentionStore } from './mention-store.ts';

export function useMentions(people: readonly PersonReference[]) {
  // The editor is created once, so what it asks for later is kept outside of React.
  const [store] = useState(createMentionStore);
  useEffect(() => store.setPeople(people), [store, people]);
  const { request, activeIndex } = useSyncExternalStore(store.subscribe, store.read);
  return {
    extension: store.extension,
    activeIndex,
    request: request && request.people.length > 0 ? request : undefined,
  };
}
