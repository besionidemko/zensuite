/** The company directory: what every signed-in person may see about colleagues. */
import * as z from 'zod';
import { pageOf, pageQuerySchema } from './pagination.ts';

export const personSchema = z.object({
  id: z.uuid(),
  fullName: z.string(),
  email: z.string(),
  jobTitle: z.string().nullable(),
  manager: z.object({ id: z.uuid(), fullName: z.string() }).nullable(),
});
export type Person = z.infer<typeof personSchema>;

export const peopleQuerySchema = pageQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
});
export type PeopleQuery = z.infer<typeof peopleQuerySchema>;

export const peoplePageSchema = pageOf(personSchema);
