/** Brings changes made by colleagues, or in another tab, into everything on screen. */
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import type { LiveEvent, TaskSummary } from '@zensuite/contracts';
import { useAnnounce } from '@zensuite/ui';
import { currentUserQuery } from '../../api/current-user.ts';
import { projectQuery, projectsQuery } from '../../api/projects.ts';
import { SPRINTS_KEY } from '../../api/sprints.ts';
import { approvalsQuery, TIME_KEY } from '../../api/time.ts';
import {
  applySavedTask,
  findCachedTask,
  refreshFilteredLists,
  removeCachedTasks,
} from '../tasks/data/task-cache.ts';
import { countPendingChanges } from '../tasks/data/task-mutations.ts';
import { TASK_LISTS_KEY, taskKeyOf, taskQuery } from '../tasks/data/task-queries.ts';
import { notificationsKey } from '../notifications/notifications-api.ts';
import { exportsQuery, REPORTS_KEY } from '../../api/reports.ts';
import { openLiveConnection } from './live-connection.ts';

/** Many changes in a row, such as a bulk edit, cause one refresh of filtered lists. */
const REFRESH_PAUSE = 1000;

function createListRefresher(queryClient: QueryClient) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return {
    schedule: () => {
      timer ??= setTimeout(() => {
        timer = undefined;
        void refreshFilteredLists(queryClient);
      }, REFRESH_PAUSE);
    },
    stop: () => clearTimeout(timer),
  };
}

function invalidate(queryClient: QueryClient, ...keys: (readonly unknown[])[]) {
  for (const queryKey of keys) void queryClient.invalidateQueries({ queryKey });
}

type EventEffects = { scheduleRefresh: () => void; announceTask: (task: TaskSummary) => void };

function applySavedEvent(
  queryClient: QueryClient,
  { task, previousKey }: Extract<LiveEvent, { type: 'task.saved' }>,
  { scheduleRefresh, announceTask }: EventEffects,
) {
  if (previousKey) removeCachedTasks(queryClient, [previousKey]);
  // The answer to this browser's own change is newer than the message about it.
  if (countPendingChanges(queryClient, task.key) > 0) return;
  const shown = findCachedTask(queryClient, task.key);
  if (applySavedTask(queryClient, task)) scheduleRefresh();
  // This browser already knows about its own changes, and about tasks it does not show.
  if (!shown || shown.version >= task.version) return;
  announceTask(task);
  invalidate(queryClient, taskQuery(task.key).queryKey, [...taskKeyOf(task.key), 'activity']);
}

function applyLiveEvent(queryClient: QueryClient, event: LiveEvent, effects: EventEffects) {
  switch (event.type) {
    case 'task.saved':
      applySavedEvent(queryClient, event, effects);
      break;
    case 'task.removed':
      removeCachedTasks(queryClient, [event.taskKey]);
      break;
    case 'task.discussion_changed':
      invalidate(queryClient, taskKeyOf(event.taskKey));
      break;
    case 'project.changed':
      // A renamed status or label also appears inside tasks.
      invalidate(
        queryClient,
        projectQuery(event.projectKey).queryKey,
        projectsQuery.queryKey,
        SPRINTS_KEY,
        TASK_LISTS_KEY,
      );
      break;
    case 'time.changed':
      invalidate(queryClient, TIME_KEY, REPORTS_KEY);
      break;
    case 'approvals.changed':
      invalidate(queryClient, approvalsQuery.queryKey);
      break;
    case 'exports.changed':
      invalidate(queryClient, exportsQuery.queryKey);
      break;
    case 'notifications.changed':
      invalidate(queryClient, notificationsKey);
      break;
  }
}

export function useLiveUpdates() {
  const { t } = useTranslation();
  const announce = useAnnounce();
  const queryClient = useQueryClient();

  useEffect(() => {
    const refresher = createListRefresher(queryClient);
    const effects: EventEffects = {
      scheduleRefresh: refresher.schedule,
      announceTask: (task) => {
        const values = { key: task.key, title: task.title, status: task.status.name };
        announce(t('live.taskChanged', values));
      },
    };
    const closeConnection = openLiveConnection({
      onEvent: (event) => applyLiveEvent(queryClient, event, effects),
      onReconnected: () => void queryClient.invalidateQueries(),
      // Loading the person again finds the session gone and leads to the sign-in page.
      onSessionEnded: () => void queryClient.invalidateQueries(currentUserQuery),
    });
    return () => {
      refresher.stop();
      closeConnection();
    };
  }, [queryClient, announce, t]);
}
