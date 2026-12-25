/** Accounts as administrators see and change them. */
import * as z from 'zod';
import { elevatedRoleSchema } from './access.ts';
import { pageOf } from './pagination.ts';
import { peopleQuerySchema } from './people.ts';
import { userStatuses } from './values.ts';

export const userStatusSchema = z.enum(userStatuses);

export const managedUserSchema = z.object({
  id: z.uuid(),
  fullName: z.string(),
  email: z.string(),
  status: userStatusSchema,
  roles: z.array(elevatedRoleSchema),
  lastSeenAt: z.iso.datetime().nullable(),
  version: z.number().int(),
});
export type ManagedUser = z.infer<typeof managedUserSchema>;

export const managedUsersQuerySchema = peopleQuerySchema.extend({
  role: elevatedRoleSchema.optional(),
  status: userStatusSchema.optional(),
});
export type ManagedUsersQuery = z.infer<typeof managedUsersQuerySchema>;

export const managedUsersPageSchema = pageOf(managedUserSchema);

export const changeRolesSchema = z.object({
  roles: z.array(elevatedRoleSchema).max(3),
  version: z.number().int(),
});
export type ChangeRoles = z.infer<typeof changeRolesSchema>;

export const changeStatusSchema = z.object({
  status: userStatusSchema,
  version: z.number().int(),
});
export type ChangeStatus = z.infer<typeof changeStatusSchema>;
