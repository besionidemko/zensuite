/** Creates accounts and contexts for tests with sensible defaults. */
import { randomUUID } from 'node:crypto';
import type { ElevatedRole } from '@zensuite/contracts';
import { userRoles, users, type Database } from '@zensuite/db';
import { createActor, type ActorContext } from '../src/index.ts';

type PersonOptions = {
  fullName?: string;
  roles?: ElevatedRole[];
  managerId?: string;
};

export async function addPerson(database: Database, options: PersonOptions = {}) {
  const [person] = await database
    .insert(users)
    .values({
      email: `${randomUUID()}@zentech.example`,
      fullName: options.fullName ?? 'Test Person',
      managerId: options.managerId ?? null,
    })
    .returning();
  if (!person) throw new Error('The person was not created.');
  if (options.roles?.length) {
    await database
      .insert(userRoles)
      .values(options.roles.map((role) => ({ userId: person.id, role })));
  }
  return person;
}

export function contextOf(
  database: Database,
  userId: string,
  roles: ElevatedRole[] = [],
  publish: ActorContext['publish'] = () => undefined,
): ActorContext {
  return {
    database,
    requestId: 'test-request',
    actor: createActor(userId, roles),
    publish,
  };
}
