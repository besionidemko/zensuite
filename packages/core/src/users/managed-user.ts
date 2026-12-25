/** Loads accounts in the shape administrators see. */
import type { ManagedUser } from '@zensuite/contracts';
import { users } from '@zensuite/db';
import { elevatedRolesOfUser } from './elevated-roles.ts';

export const managedUserColumns = {
  id: users.id,
  fullName: users.fullName,
  email: users.email,
  status: users.status,
  roles: elevatedRolesOfUser,
  lastSeenAt: users.lastSeenAt,
  version: users.version,
};

export type ManagedUserRow = Omit<ManagedUser, 'lastSeenAt'> & { lastSeenAt: Date | null };

export function toManagedUser(row: ManagedUserRow): ManagedUser {
  return { ...row, lastSeenAt: row.lastSeenAt?.toISOString() ?? null };
}
