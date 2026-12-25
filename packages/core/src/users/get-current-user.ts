/** Describes the signed-in person to the web app. */
import { eq } from 'drizzle-orm';
import type { CurrentUser } from '@zensuite/contracts';
import { users } from '@zensuite/db';
import { capabilitiesOf } from '../access/capabilities.ts';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';

export async function getCurrentUser({ database, actor }: ActorContext): Promise<CurrentUser> {
  const [user] = await database.select().from(users).where(eq(users.id, actor.userId));
  if (!user) throw new DomainError('unauthenticated', 'Sign in to continue.');

  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    roles: [...actor.roles],
    capabilities: capabilitiesOf(actor),
    preferences: {
      locale: user.locale,
      theme: user.theme,
      density: user.density,
      timeZone: user.timeZone,
    },
  };
}
