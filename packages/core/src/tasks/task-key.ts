/** Splits and builds task keys such as ZEN-12. */
import { sql } from 'drizzle-orm';
import { projects, tasks } from '@zensuite/db';

export function parseTaskKey(key: string) {
  const separator = key.lastIndexOf('-');
  return { projectKey: key.slice(0, separator), number: Number(key.slice(separator + 1)) };
}

export const toTaskKey = (projectKey: string, number: number) => `${projectKey}-${String(number)}`;

/** The current key of a task, for queries that join its project. */
export const taskKeyColumn = sql<string>`${projects.key} || '-' || ${tasks.number}`;
