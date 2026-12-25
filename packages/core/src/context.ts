/** What every domain function needs to know: the database, who is acting, and for which request. */
import type { Database } from '@zensuite/db';
import type { Actor } from './access/actor.ts';

/** For work that happens before anyone is signed in. */
export type AnonymousContext = {
  database: Database;
  requestId: string;
};

export type ActorContext = AnonymousContext & {
  actor: Actor;
};
