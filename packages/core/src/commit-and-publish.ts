/** Runs a change and tells open browsers about it only once it is safely stored. */
import type { LiveMessage } from '@zensuite/contracts';
import type { Database } from '@zensuite/db';
import type { ActorContext } from './context.ts';

export type Announce = (message: LiveMessage) => void;

export async function commitAndPublish<Result>(
  { database, publish }: ActorContext,
  change: (transaction: Database, announce: Announce) => Promise<Result>,
): Promise<Result> {
  const messages: LiveMessage[] = [];
  const result = await database.transaction((transaction) =>
    change(transaction, (message) => messages.push(message)),
  );
  messages.forEach(publish);
  return result;
}
