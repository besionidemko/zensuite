/** Discussion on a task, newest first, with a place to add to it. */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PersonReference } from '@zensuite/contracts';
import { Button, Skeleton } from '@zensuite/ui';
import { PageError } from '../../../components/page-error.tsx';
import { useDraft } from '../../../use-draft.ts';
import { LazyEditor } from '../editor/lazy-editor.tsx';
import { CommentItem } from './comment-item.tsx';
import { useCommentActions, useComments } from './comments-api.ts';

type TaskCommentsProps = { taskKey: string; people: readonly PersonReference[] };

export function TaskComments({ taskKey, people }: TaskCommentsProps) {
  const { t } = useTranslation();
  const comments = useComments(taskKey);
  const actions = useCommentActions(taskKey);
  const [draft, saveDraft] = useDraft(`comment:${taskKey}`);
  const [isWriting, setIsWriting] = useState(draft !== undefined);

  function add() {
    if (!draft) return;
    actions.add.mutate(draft, {
      onSuccess: () => {
        saveDraft(undefined);
        setIsWriting(false);
      },
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {isWriting ? (
        <div className="flex flex-col gap-2">
          <LazyEditor
            autoFocus={draft === undefined}
            label={t('comments.write')}
            initialHtml={draft ?? ''}
            placeholder={t('comments.placeholder')}
            people={people}
            onChange={saveDraft}
            onSubmit={add}
          />
          <div className="flex items-center gap-2">
            <Button
              variant="primary"
              disabled={!draft}
              isBusy={actions.add.isPending}
              onClick={add}
            >
              {t('comments.send')}
            </Button>
            {!draft && <Button onClick={() => setIsWriting(false)}>{t('common.cancel')}</Button>}
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsWriting(true)}
          className="h-control rounded-md border border-line-control bg-surface-raised px-3 text-left text-ink-muted transition-colors hover:border-ink-muted"
        >
          {t('comments.write')}
        </button>
      )}
      {comments.error && !comments.items && (
        <PageError error={comments.error} reset={comments.retry} />
      )}
      {!comments.items && !comments.error && <Skeleton className="h-16" />}
      <ul aria-label={t('tasks.comments')} className="flex flex-col gap-5">
        {comments.items?.map((comment) => (
          <CommentItem key={comment.id} comment={comment} people={people} actions={actions} />
        ))}
      </ul>
      {comments.hasMore && (
        <Button isBusy={comments.isLoadingMore} onClick={comments.loadMore}>
          {t('common.showMore')}
        </Button>
      )}
    </div>
  );
}
