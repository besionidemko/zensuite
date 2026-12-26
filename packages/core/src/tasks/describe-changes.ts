/** Writes history entries in readable values, so they still make sense after a rename or removal. */
import { eq, inArray } from 'drizzle-orm';
import type { PgColumn } from 'drizzle-orm/pg-core';
import type { ActivityField } from '@zensuite/contracts';
import {
  components,
  labels,
  milestones,
  projects,
  sprints,
  tasks,
  users,
  workflowStatuses,
  type Database,
} from '@zensuite/db';
import type { ActivityChange } from '../discussion/record-activity.ts';
import type { TaskRow } from './task-access.ts';
import type { TaskColumns } from './task-columns.ts';
import { taskKeyColumn } from './task-key.ts';

type Describe = (database: Database, value: string) => Promise<string | null>;
type NamedTable =
  typeof users | typeof components | typeof milestones | typeof sprints | typeof workflowStatuses;

const nameFrom =
  (table: NamedTable, name: PgColumn): Describe =>
  async (database, id) => {
    const [row] = await database.select({ name }).from(table).where(eq(table.id, id));
    return typeof row?.name === 'string' ? row.name : null;
  };

const keyOfTask: Describe = async (database, id) => {
  const [row] = await database
    .select({ key: taskKeyColumn })
    .from(tasks)
    .innerJoin(projects, eq(projects.id, tasks.projectId))
    .where(eq(tasks.id, id));
  return row?.key ?? null;
};

/** The columns that appear in the history. Without a description, the value reads well as it is. */
const trackedColumns: {
  column: keyof TaskRow & keyof TaskColumns;
  field: ActivityField;
  describe?: Describe;
}[] = [
  { column: 'title', field: 'title' },
  // The full text would drown everything else, so the history only says that it changed.
  { column: 'description', field: 'description', describe: () => Promise.resolve(null) },
  { column: 'type', field: 'type' },
  {
    column: 'statusId',
    field: 'status',
    describe: nameFrom(workflowStatuses, workflowStatuses.name),
  },
  { column: 'priority', field: 'priority' },
  { column: 'assigneeId', field: 'assignee', describe: nameFrom(users, users.fullName) },
  { column: 'reporterId', field: 'reporter', describe: nameFrom(users, users.fullName) },
  { column: 'parentId', field: 'parent', describe: keyOfTask },
  { column: 'componentId', field: 'component', describe: nameFrom(components, components.name) },
  { column: 'sprintId', field: 'sprint', describe: nameFrom(sprints, sprints.name) },
  { column: 'milestoneId', field: 'milestone', describe: nameFrom(milestones, milestones.name) },
  { column: 'points', field: 'points' },
  { column: 'estimateMinutes', field: 'estimate' },
  { column: 'startDate', field: 'start_date' },
  { column: 'dueDate', field: 'due_date' },
];

export async function describeChanges(
  database: Database,
  before: TaskRow,
  after: TaskColumns,
): Promise<ActivityChange[]> {
  const changes: ActivityChange[] = [];
  for (const { column, field, describe } of trackedColumns) {
    const next = after[column];
    const previous = before[column];
    if (next === undefined || next === previous) continue;

    const toText = async (value: typeof previous) => {
      if (value === null) return null;
      return describe ? describe(database, String(value)) : String(value);
    };
    changes.push({ field, before: await toText(previous), after: await toText(next) });
  }
  return changes;
}

export async function describeLabels(database: Database, labelIds: readonly string[]) {
  if (labelIds.length === 0) return null;
  const rows = await database
    .select({ name: labels.name })
    .from(labels)
    .where(inArray(labels.id, [...labelIds]))
    .orderBy(labels.name);
  return rows.map((label) => label.name).join(', ');
}
