/** SQL expression that reads a person's elevated roles as one array. */
import { sql } from 'drizzle-orm';
import type { ElevatedRole } from '@zensuite/contracts';
import { userRoles, users } from '@zensuite/db';

export const elevatedRolesOfUser = sql<ElevatedRole[]>`(
  SELECT coalesce(array_agg(role ORDER BY role)::text[], '{}')
  FROM ${userRoles} WHERE ${userRoles.userId} = ${users.id}
)`;
