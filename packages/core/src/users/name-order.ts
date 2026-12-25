/** Sorting, paging and searching people by name, correct for every alphabet. */
import { ilike, or, sql, type SQL } from 'drizzle-orm';
import { users } from '@zensuite/db';
import { decodeNameCursor } from '../cursor.ts';

const nameInAlphabeticalOrder = sql`${users.fullName} COLLATE "und-x-icu"`;

export const byName = [nameInAlphabeticalOrder, users.id] as const;

export function afterNameCursor(cursor: string | undefined): SQL | undefined {
  if (cursor === undefined) return undefined;
  const [name, id] = decodeNameCursor(cursor);
  return sql`(${nameInAlphabeticalOrder}, ${users.id}) > (${name}, ${id}::uuid)`;
}

export function matchesNameOrEmail(search: string | undefined): SQL | undefined {
  if (!search) return undefined;
  const pattern = `%${search.replaceAll(/[\\%_]/g, String.raw`\$&`)}%`;
  return or(ilike(users.fullName, pattern), ilike(users.email, pattern));
}
