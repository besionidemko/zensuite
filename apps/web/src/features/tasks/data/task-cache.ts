/** Keeps every cached list and open task in step with a change, whoever made it. */
import type { InfiniteData, QueryClient } from '@tanstack/react-query';
import type { Page, TaskCollection, TaskDetail, TaskSummary } from '@zensuite/contracts';
import { SPRINTS_KEY } from '../../../api/sprints.ts';
import { compareRanks } from './compare-ranks.ts';
import { TASK_LISTS_KEY, taskKeyOf, taskQuery, type TaskListScope } from './task-queries.ts';

type CachedList = TaskCollection | InfiniteData<Page<TaskSummary>>;

function mapTasks(list: CachedList, change: (tasks: TaskSummary[]) => TaskSummary[]): CachedList {
  return 'tasks' in list
    ? { ...list, tasks: change(list.tasks) }
    : { ...list, pages: list.pages.map((page) => ({ ...page, items: change(page.items) })) };
}

const tasksIn = (list: CachedList) =>
  'tasks' in list ? list.tasks : list.pages.flatMap((page) => page.items);

function cachedLists(queryClient: QueryClient) {
  return queryClient.getQueriesData<CachedList>({ queryKey: TASK_LISTS_KEY });
}

export function findCachedTask(queryClient: QueryClient, taskKey: string) {
  const opened = queryClient.getQueryData<TaskDetail>(taskQuery(taskKey).queryKey);
  if (opened) return opened;
  for (const [, list] of cachedLists(queryClient)) {
    const found = list && tasksIn(list).find((task) => task.key === taskKey);
    if (found) return found;
  }
  return undefined;
}

/** Changes a task wherever it is shown, without moving it into or out of any list. */
export function patchCachedTask(
  queryClient: QueryClient,
  taskKey: string,
  changes: Partial<TaskSummary>,
) {
  const patch = (tasks: TaskSummary[]) =>
    tasks.map((task) => (task.key === taskKey ? { ...task, ...changes } : task));
  for (const [queryKey, list] of cachedLists(queryClient)) {
    if (!list || !tasksIn(list).some((task) => task.key === taskKey)) continue;
    queryClient.setQueryData(queryKey, mapTasks(list, patch));
  }
  queryClient.setQueryData<TaskDetail>(taskQuery(taskKey).queryKey, (task) =>
    task ? { ...task, ...changes } : task,
  );
}

function scopeOf(queryKey: readonly unknown[]) {
  // Every key below TASK_LISTS_KEY is built by taskListKey.
  return queryKey[TASK_LISTS_KEY.length] as TaskListScope;
}

/** An unfiltered board shows all current tasks of its project, so a new one certainly belongs. */
function isWholeBoard({ view, filters }: TaskListScope) {
  return view === 'board' && Object.values(filters).every((value) => value === undefined);
}

function addToWholeBoards(queryClient: QueryClient, task: TaskSummary) {
  for (const [queryKey, list] of cachedLists(queryClient)) {
    const scope = scopeOf(queryKey);
    if (!list || scope.projectKey !== task.projectKey || !isWholeBoard(scope)) continue;
    if (tasksIn(list).some(({ id }) => id === task.id)) continue;
    const insert = (tasks: TaskSummary[]) => [...tasks, task].toSorted(compareRanks);
    queryClient.setQueryData(queryKey, mapTasks(list, insert));
  }
}

/** The parts of a task that decide which lists it is in, and where. */
const placingFields = [
  ...(['title', 'type', 'status', 'priority', 'assignee', 'reporter', 'labels', 'parent'] as const),
  ...([
    'componentId',
    'sprintId',
    'milestoneId',
    'points',
    'estimateMinutes',
    'startDate',
  ] as const),
  ...(['dueDate', 'rank'] as const),
];

function isPlacedDifferently(before: TaskSummary | undefined, after: TaskSummary) {
  return (
    !before ||
    placingFields.some((field) => JSON.stringify(before[field]) !== JSON.stringify(after[field]))
  );
}

/** Lists that cannot tell by themselves whether the task still belongs ask the server again. */
export function refreshFilteredLists(queryClient: QueryClient, projectKey?: string) {
  void queryClient.invalidateQueries({ queryKey: SPRINTS_KEY });
  return queryClient.invalidateQueries({
    queryKey: TASK_LISTS_KEY,
    predicate: ({ queryKey }) => {
      const scope = scopeOf(queryKey);
      const isSameProject = !projectKey || !scope.projectKey || scope.projectKey === projectKey;
      return isSameProject && !isWholeBoard(scope);
    },
  });
}

/** Shows the server's version of a task. Reports whether filtered lists may need a refresh. */
export function applySavedTask(
  queryClient: QueryClient,
  task: TaskSummary,
  before = findCachedTask(queryClient, task.key),
) {
  // A message can arrive late, after the answer to a newer change.
  const shown = findCachedTask(queryClient, task.key);
  if (shown && shown.version > task.version) return false;
  patchCachedTask(queryClient, task.key, task);
  addToWholeBoards(queryClient, task);
  return isPlacedDifferently(before, task);
}

export function removeCachedTasks(queryClient: QueryClient, taskKeys: readonly string[]) {
  const remove = (tasks: TaskSummary[]) => tasks.filter((task) => !taskKeys.includes(task.key));
  for (const [queryKey, list] of cachedLists(queryClient)) {
    if (list) queryClient.setQueryData(queryKey, mapTasks(list, remove));
  }
  void queryClient.invalidateQueries({ queryKey: SPRINTS_KEY });
  // Someone may still have the task open: it then shows that it is in the trash.
  for (const key of taskKeys) void queryClient.invalidateQueries({ queryKey: taskKeyOf(key) });
}
