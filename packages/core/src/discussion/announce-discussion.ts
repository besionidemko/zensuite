/** Tells open browsers that something inside a task changed: comments, checklist, files, links. */
import type { Announce } from '../commit-and-publish.ts';

export function announceDiscussion(
  announce: Announce,
  { projectId, taskKey }: { projectId: string; taskKey: string },
) {
  announce({ audience: { projectId }, event: { type: 'task.discussion_changed', taskKey } });
}
