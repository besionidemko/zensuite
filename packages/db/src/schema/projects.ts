/** Projects with their members, workflow and lists of labels, components and milestones. */
import { sql } from 'drizzle-orm';
import {
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { colorNames, projectRoles, projectStatuses, statusCategories } from '@zensuite/contracts';
import { users } from './users.ts';

export const projectStatus = pgEnum('project_status', projectStatuses);
export const projectRole = pgEnum('project_role', projectRoles);
export const colorName = pgEnum('color_name', colorNames);
export const statusCategory = pgEnum('status_category', statusCategories);

const id = () =>
  uuid()
    .primaryKey()
    .default(sql`uuidv7()`);

export const clients = pgTable('clients', {
  id: id(),
  name: text().notNull().unique(),
});

export const projects = pgTable(
  'projects',
  {
    id: id(),
    key: text().notNull().unique(),
    name: text().notNull(),
    description: text().notNull().default(''),
    color: colorName().notNull(),
    status: projectStatus().notNull().default('active'),
    clientId: uuid('client_id').references(() => clients.id, { onDelete: 'set null' }),
    startDate: date('start_date'),
    endDate: date('end_date'),
    nextTaskNumber: integer('next_task_number').notNull().default(1),
    version: integer().notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    check('projects_key_format', sql`${table.key} ~ '^[A-Z][A-Z0-9]{1,9}$'`),
    check('projects_end_after_start', sql`${table.endDate} >= ${table.startDate}`),
  ],
);

const projectId = () =>
  uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' });

export const projectMembers = pgTable(
  'project_members',
  {
    projectId: projectId(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: projectRole().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.projectId, table.userId] }),
    index('project_members_user_index').on(table.userId),
    uniqueIndex('project_members_one_lead')
      .on(table.projectId)
      .where(sql`${table.role} = 'lead'`),
  ],
);

export const workflowStatuses = pgTable(
  'workflow_statuses',
  {
    id: id(),
    projectId: projectId(),
    name: text().notNull(),
    category: statusCategory().notNull(),
    position: integer().notNull(),
    wipLimit: integer('wip_limit'),
  },
  (table) => [
    // Lets tasks refer to project and status together, so they always match.
    unique('workflow_statuses_project_and_id').on(table.projectId, table.id),
    check('workflow_statuses_wip_limit_positive', sql`${table.wipLimit} > 0`),
  ],
);

export const labels = pgTable(
  'labels',
  { id: id(), projectId: projectId(), name: text().notNull(), color: colorName().notNull() },
  (table) => [index('labels_project_index').on(table.projectId)],
);

export const components = pgTable(
  'components',
  { id: id(), projectId: projectId(), name: text().notNull() },
  (table) => [index('components_project_index').on(table.projectId)],
);

export const milestones = pgTable(
  'milestones',
  { id: id(), projectId: projectId(), name: text().notNull(), dueDate: date('due_date') },
  (table) => [index('milestones_project_index').on(table.projectId)],
);
