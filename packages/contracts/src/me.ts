/** The signed-in person: profile, preferences and open sessions. */
import * as z from 'zod';
import { capabilitiesSchema, globalRoleSchema } from './access.ts';
import { densities, locales, themes } from './values.ts';

function isKnownTimeZone(timeZone: string) {
  try {
    new Intl.DateTimeFormat('en', { timeZone });
    return true;
  } catch {
    return false;
  }
}

export const preferencesSchema = z.object({
  locale: z.enum(locales),
  theme: z.enum(themes),
  density: z.enum(densities),
  timeZone: z.string().max(64).refine(isKnownTimeZone, 'Unknown time zone'),
});
export type Preferences = z.infer<typeof preferencesSchema>;

export const updatePreferencesSchema = preferencesSchema.partial();
export type UpdatePreferences = z.infer<typeof updatePreferencesSchema>;

export const currentUserSchema = z.object({
  id: z.uuid(),
  fullName: z.string(),
  email: z.string(),
  roles: z.array(globalRoleSchema),
  capabilities: capabilitiesSchema,
  preferences: preferencesSchema,
});
export type CurrentUser = z.infer<typeof currentUserSchema>;

export const openSessionSchema = z.object({
  id: z.uuid(),
  userAgent: z.string().nullable(),
  createdAt: z.iso.datetime(),
  lastSeenAt: z.iso.datetime(),
  isCurrent: z.boolean(),
});
export type OpenSession = z.infer<typeof openSessionSchema>;

export const openSessionsSchema = z.object({ items: z.array(openSessionSchema) });
