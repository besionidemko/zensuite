/** Named combinations of filters, kept for one person or shared with a project. */
import * as z from 'zod';
import { personReferenceSchema, shortNameSchema } from './shared-fields.ts';
import { taskViews } from './work-values.ts';

const MAXIMUM_SEARCH_LENGTH = 4000;

/** The address bar's search parameters. The web app checks them again when it opens a view. */
const viewSearchSchema = z
  .record(z.string().max(40), z.union([z.string(), z.number(), z.array(z.string())]))
  .refine((search) => JSON.stringify(search).length <= MAXIMUM_SEARCH_LENGTH);

export const savedViewSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  owner: personReferenceSchema,
  isShared: z.boolean(),
  view: z.enum(taskViews),
  search: viewSearchSchema,
});
export type SavedView = z.infer<typeof savedViewSchema>;

export const createSavedViewSchema = z.object({
  name: shortNameSchema,
  isShared: z.boolean(),
  view: z.enum(taskViews),
  search: viewSearchSchema,
});
export type CreateSavedView = z.infer<typeof createSavedViewSchema>;
