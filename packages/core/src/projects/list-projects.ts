/** Lists every project the signed-in person may see. */
import { and, isNull } from 'drizzle-orm';
import type { ProjectSummary } from '@zensuite/contracts';
import { projects } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { visibleProjects } from './project-access.ts';
import { loadProjectSummaries } from './project-summary.ts';

export function listProjects(context: ActorContext): Promise<ProjectSummary[]> {
  return loadProjectSummaries(
    context.database,
    and(isNull(projects.deletedAt), visibleProjects(context)),
  );
}
