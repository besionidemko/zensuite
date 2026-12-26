/** People, their elevated roles and the external identities they sign in with. */
import { sql } from 'drizzle-orm';
import {
  check,
  foreignKey,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { MINUTES_PER_WORKDAY } from '@zensuite/contracts';

export const userStatus = pgEnum('user_status', ['active', 'deactivated']);
export const elevatedRole = pgEnum('elevated_role', ['admin', 'hr', 'manager']);
export const identityProvider = pgEnum('identity_provider', ['google', 'microsoft']);
export const themePreference = pgEnum('theme_preference', ['system', 'light', 'dark']);
export const densityPreference = pgEnum('density_preference', ['comfortable', 'compact']);
export const localePreference = pgEnum('locale_preference', ['en', 'sq']);

export const users = pgTable(
  'users',
  {
    id: uuid()
      .primaryKey()
      .default(sql`uuidv7()`),
    email: text().notNull().unique(),
    fullName: text('full_name').notNull(),
    jobTitle: text('job_title'),
    managerId: uuid('manager_id'),
    status: userStatus().notNull().default('active'),
    locale: localePreference().notNull().default('en'),
    theme: themePreference().notNull().default('system'),
    density: densityPreference().notNull().default('comfortable'),
    timeZone: text('time_zone').notNull().default('Europe/Tirane'),
    /** From Monday to Friday. Decides how much fits into a sprint. */
    minutesPerWorkday: integer('minutes_per_workday').notNull().default(MINUTES_PER_WORKDAY),
    version: integer().notNull().default(1),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    foreignKey({ columns: [table.managerId], foreignColumns: [table.id] }).onDelete('restrict'),
    index('users_manager_id_index').on(table.managerId),
    check('users_email_is_lowercase', sql`${table.email} = lower(${table.email})`),
    check('users_workday_length', sql`${table.minutesPerWorkday} BETWEEN 0 AND 1440`),
    check('users_do_not_manage_themselves', sql`${table.managerId} <> ${table.id}`),
  ],
);

export const userRoles = pgTable(
  'user_roles',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: elevatedRole().notNull(),
    grantedAt: timestamp('granted_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.role] })],
);

export const userIdentities = pgTable(
  'user_identities',
  {
    provider: identityProvider().notNull(),
    subject: text().notNull(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.provider, table.subject] }),
    unique('user_identities_one_per_provider').on(table.userId, table.provider),
  ],
);
