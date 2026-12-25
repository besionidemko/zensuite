/** Keeps unfinished text in the browser, so closing a page or losing the connection loses nothing. */
import { useState } from 'react';
import { useCurrentUser } from './api/current-user.ts';

const PREFIX = 'zensuite.draft';

/** `name` says what is being written, such as `comment:ZEN-12`. */
export function useDraft(name: string) {
  // People who share a computer must not find each other's drafts in their forms.
  const storageKey = `${PREFIX}.${useCurrentUser().id}.${name}`;
  const [draft, setDraft] = useState(() => localStorage.getItem(storageKey) ?? undefined);

  function save(text: string | undefined) {
    setDraft(text);
    if (text) localStorage.setItem(storageKey, text);
    else localStorage.removeItem(storageKey);
  }
  return [draft, save] as const;
}
