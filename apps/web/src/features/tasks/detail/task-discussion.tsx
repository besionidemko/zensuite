/** Switches between the comments on a task and its history. */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PersonReference, TaskDetail } from '@zensuite/contracts';
import { SegmentedControl } from '@zensuite/ui';
import { TaskActivity } from './task-activity.tsx';
import { TaskComments } from './task-comments.tsx';

type TaskDiscussionProps = { task: TaskDetail; people: readonly PersonReference[] };

export function TaskDiscussion({ task, people }: TaskDiscussionProps) {
  const { t } = useTranslation();
  const [shown, setShown] = useState<'comments' | 'activity'>('comments');
  return (
    <section className="flex flex-col gap-4 border-t border-line pt-4">
      <SegmentedControl
        label={t('tasks.discussion')}
        value={shown}
        options={[
          { value: 'comments', label: `${t('tasks.comments')} (${String(task.commentCount)})` },
          { value: 'activity', label: t('activity.title') },
        ]}
        onValueChange={setShown}
      />
      {shown === 'comments' ? (
        <TaskComments taskKey={task.key} people={people} />
      ) : (
        <TaskActivity taskKey={task.key} />
      )}
    </section>
  );
}
