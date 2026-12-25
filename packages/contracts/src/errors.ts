/** Error codes and the one error format returned by every endpoint. */
import * as z from 'zod';
import { errorCodes } from './values.ts';

export const errorCodeSchema = z.enum(errorCodes);

export const errorResponseSchema = z.object({
  error: z.object({
    code: errorCodeSchema,
    message: z.string(),
    requestId: z.string(),
    fields: z.array(z.object({ path: z.string(), message: z.string() })).optional(),
  }),
});
export type ErrorResponse = z.infer<typeof errorResponseSchema>;
