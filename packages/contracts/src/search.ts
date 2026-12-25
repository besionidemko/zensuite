/** Results of searching across tasks, comments, projects and people. */
import * as z from 'zod';
import { colorNameSchema } from './shared-fields.ts';
import { taskLinkSchema } from './tasks.ts';

export const searchQuerySchema = z.object({ text: z.string().trim().min(1).max(200) });

export const searchResultsSchema = z.object({
  tasks: z.array(taskLinkSchema),
  comments: z.array(z.object({ taskKey: z.string(), taskTitle: z.string(), excerpt: z.string() })),
  projects: z.array(z.object({ key: z.string(), name: z.string(), color: colorNameSchema })),
  people: z.array(z.object({ id: z.uuid(), fullName: z.string(), email: z.string() })),
});
export type SearchResults = z.infer<typeof searchResultsSchema>;
