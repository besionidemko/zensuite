/** Reads and writes the discussion on a task. */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type { Comment, Page, ReactionName } from '@zensuite/contracts';
import { useToast } from '@zensuite/ui';
import { fetchData, sendCommand } from '../../../api/api-client.ts';
import { apiErrorCodeOf } from '../../../api/api-error.ts';
import { usePagedList } from '../../../api/use-paged-list.ts';
import { taskKeyOf } from '../data/task-queries.ts';

const commentsKey = (taskKey: string) => [...taskKeyOf(taskKey), 'comments'];

export function useComments(taskKey: string) {
  return usePagedList({
    queryKey: commentsKey(taskKey),
    loadPage: (cursor, signal) =>
      fetchData<Page<Comment>>(`/tasks/${taskKey}/comments`, { query: { cursor }, signal }),
  });
}

function useCommentMutation<Input>(taskKey: string, send: (input: Input) => Promise<unknown>) {
  const { t } = useTranslation();
  const showToast = useToast();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: send,
    onError: (error) => showToast({ tone: 'danger', text: t(`errors.${apiErrorCodeOf(error)}`) }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: commentsKey(taskKey) }),
  });
}

export function useCommentActions(taskKey: string) {
  const { t } = useTranslation();
  const showToast = useToast();
  const path = `/tasks/${taskKey}/comments`;

  const add = useCommentMutation(taskKey, (body: string) =>
    fetchData<Comment>(path, { method: 'POST', body: { body } }),
  );
  const edit = useCommentMutation(taskKey, ({ id, body }: { id: string; body: string }) =>
    fetchData<Comment>(`${path}/${id}`, { method: 'PATCH', body: { body } }),
  );
  const restore = useCommentMutation(taskKey, (id: string) =>
    sendCommand(`${path}/${id}/restore`, { method: 'POST' }),
  );
  const remove = useCommentMutation(taskKey, async (id: string) => {
    await sendCommand(`${path}/${id}`, { method: 'DELETE' });
    showToast({
      text: t('comments.deleted'),
      action: { label: t('common.undo'), onSelect: () => restore.mutate(id) },
    });
  });
  const react = useCommentMutation(
    taskKey,
    ({ id, name, isOn }: { id: string; name: ReactionName; isOn: boolean }) =>
      sendCommand(`${path}/${id}/reactions/${name}`, { method: isOn ? 'PUT' : 'DELETE' }),
  );
  return { add, edit, remove, react };
}

export type CommentActions = ReturnType<typeof useCommentActions>;
