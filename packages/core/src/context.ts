/** What every domain function needs: the database, who is acting, and how to tell open browsers. */
import type { LiveMessage } from '@zensuite/contracts';
import type { Database } from '@zensuite/db';
import type { Actor } from './access/actor.ts';

/** For work that happens before anyone is signed in. */
export type AnonymousContext = {
  database: Database;
  requestId: string;
};

export type ActorContext = AnonymousContext & {
  actor: Actor;
  /** Tells open browsers about a change. Call it only after the change is committed. */
  publish: (message: LiveMessage) => void;
};
