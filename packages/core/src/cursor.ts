/** Encodes and decodes the opaque position markers used by paged lists. */
import * as z from 'zod';
import type { Page } from '@zensuite/contracts';
import { DomainError } from './domain-error.ts';

const nameCursorSchema = z.tuple([z.string(), z.uuid()]);
const idCursorSchema = z.uuid();

export function decodeCursor<Value>(cursor: string, schema: z.ZodType<Value>): Value {
  try {
    return schema.parse(JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8')));
  } catch {
    throw new DomainError('invalid_request', 'The page cursor is not valid. Reload the list.');
  }
}

export function encodeCursor(position: string | string[]) {
  return Buffer.from(JSON.stringify(position)).toString('base64url');
}

export const decodeNameCursor = (cursor: string) => decodeCursor(cursor, nameCursorSchema);
export const decodeIdCursor = (cursor: string) => decodeCursor(cursor, idCursorSchema);

/** Queries fetch one row more than the limit; that extra row means another page exists. */
export function toPage<Row, Item>(
  rows: Row[],
  limit: number,
  toItem: (row: Row) => Item,
  cursorOf: (row: Row) => string,
): Page<Item> {
  const visible = rows.slice(0, limit);
  const last = visible.at(-1);
  return {
    items: visible.map(toItem),
    nextCursor: rows.length > limit && last !== undefined ? cursorOf(last) : null,
  };
}
