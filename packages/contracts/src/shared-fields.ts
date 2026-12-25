/** Field schemas that several areas share: people, dates, names, colors and query lists. */
import * as z from 'zod';
import { colorNames } from './work-values.ts';

export const personReferenceSchema = z.object({ id: z.uuid(), fullName: z.string() });
export type PersonReference = z.infer<typeof personReferenceSchema>;

export const colorNameSchema = z.enum(colorNames);
export const planDateSchema = z.iso.date();
export const shortNameSchema = z.string().trim().min(1).max(60);

/** A list in a query string, written as `one,two,three`. */
export function commaSeparated<Item extends z.ZodType<unknown, string>>(itemSchema: Item) {
  return z
    .string()
    .max(4000)
    .transform((text) => text.split(',').filter((part) => part !== ''))
    .pipe(z.array(itemSchema).min(1).max(100));
}

/** True when no two entries share a name, ignoring case. */
export function hasUniqueNames(items: readonly { name: string }[]) {
  return new Set(items.map((item) => item.name.toLowerCase())).size === items.length;
}
