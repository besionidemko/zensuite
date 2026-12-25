/** The person performing an action, reduced to what permission checks need. */
import type { ElevatedRole, GlobalRole } from '@zensuite/contracts';

export type Actor = {
  userId: string;
  roles: readonly GlobalRole[];
};

export function createActor(userId: string, elevatedRoles: readonly ElevatedRole[]): Actor {
  return { userId, roles: [...elevatedRoles, 'member'] };
}
