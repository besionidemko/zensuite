/** Saves the signed-in person's own display preferences. */
import { eq } from 'drizzle-orm';
import type { CurrentUser, Preferences, UpdatePreferences } from '@zensuite/contracts';
import { users } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { getCurrentUser } from './get-current-user.ts';

export async function updatePreferences(
  context: ActorContext,
  changes: UpdatePreferences,
): Promise<CurrentUser> {
  const provided = Object.fromEntries(
    Object.entries(changes).filter(([, value]) => value !== undefined),
  ) as Partial<Preferences>;

  if (Object.keys(provided).length > 0) {
    await context.database.update(users).set(provided).where(eq(users.id, context.actor.userId));
  }
  return getCurrentUser(context);
}
