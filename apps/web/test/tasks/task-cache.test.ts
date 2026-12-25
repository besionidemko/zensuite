/** Tests that every list on screen follows a change, whoever made it. */
import { QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it } from 'vitest';
import type { TaskCollection, TaskSummary } from '@zensuite/contracts';
import {
  applySavedTask,
  findCachedTask,
  refreshFilteredLists,
  removeCachedTasks,
} from '../../src/features/tasks/data/task-cache.ts';
import { boardQuery } from '../../src/features/tasks/data/task-queries.ts';
import { inProgress, sampleTask } from './sample-task.ts';

const board = boardQuery('ZEN', {}).queryKey;
const filteredBoard = boardQuery('ZEN', { priority: 'high' }).queryKey;
const otherBoard = boardQuery('SHOP', {}).queryKey;

let queryClient: QueryClient;

function show(queryKey: readonly unknown[], tasks: TaskSummary[]) {
  queryClient.setQueryData(queryKey, { tasks, isComplete: true });
}

const shownIn = (queryKey: readonly unknown[]) =>
  queryClient.getQueryData<TaskCollection>(queryKey)?.tasks ?? [];

beforeEach(() => {
  queryClient = new QueryClient();
  const tasks = [sampleTask('ZEN-1', { rank: 'a1' }), sampleTask('ZEN-3', { rank: 'a3' })];
  show(board, tasks);
  show(filteredBoard, tasks.slice(0, 1));
  show(otherBoard, []);
  return () => queryClient.clear();
});

describe('applySavedTask', () => {
  it('changes the task in every list that shows it', () => {
    const saved = sampleTask('ZEN-1', { rank: 'a1', status: inProgress, version: 2 });
    expect(applySavedTask(queryClient, saved)).toBe(true);
    expect(shownIn(board)[0]?.status).toEqual(inProgress);
    expect(shownIn(filteredBoard)[0]?.status).toEqual(inProgress);
  });

  it('adds a new task in its place, only to the whole board of its project', () => {
    applySavedTask(queryClient, sampleTask('ZEN-2', { rank: 'a2' }));
    expect(shownIn(board).map(({ key }) => key)).toEqual(['ZEN-1', 'ZEN-2', 'ZEN-3']);
    expect(shownIn(filteredBoard)).toHaveLength(1);
    expect(shownIn(otherBoard)).toEqual([]);
  });

  it('ignores a message that is older than what is shown', () => {
    applySavedTask(queryClient, sampleTask('ZEN-1', { title: 'Newer', version: 3 }));
    expect(applySavedTask(queryClient, sampleTask('ZEN-1', { title: 'Old', version: 2 }))).toBe(
      false,
    );
    expect(findCachedTask(queryClient, 'ZEN-1')?.title).toBe('Newer');
  });

  it('asks for no refresh when nothing changed that decides where a task belongs', () => {
    const saved = sampleTask('ZEN-1', { rank: 'a1', commentCount: 4, version: 2 });
    expect(applySavedTask(queryClient, saved)).toBe(false);
  });
});

describe('refreshFilteredLists', () => {
  it('asks again only for lists that cannot tell what belongs in them', async () => {
    await refreshFilteredLists(queryClient, 'ZEN');
    const isStale = (queryKey: readonly unknown[]) =>
      queryClient.getQueryState(queryKey)?.isInvalidated;
    expect(isStale(filteredBoard)).toBe(true);
    expect(isStale(board)).toBe(false);
  });
});

describe('removeCachedTasks', () => {
  it('removes a task from every list', () => {
    removeCachedTasks(queryClient, ['ZEN-1']);
    expect(shownIn(board).map(({ key }) => key)).toEqual(['ZEN-3']);
    expect(shownIn(filteredBoard)).toEqual([]);
  });
});
