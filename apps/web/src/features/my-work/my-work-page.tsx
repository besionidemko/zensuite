/** Everything assigned to the person, across projects, by how soon it is due. */
import { useTranslation } from 'react-i18next';
import { Button, MessageState } from '@zensuite/ui';
import { PageError } from '../../components/page-error.tsx';
import { PageHeader } from '../../components/page-header.tsx';
import { useFormatters } from '../../i18n/use-formatters.ts';
import { TaskLine } from '../tasks/components/task-line.tsx';
import { useCreateTask } from '../tasks/create/create-task-context.ts';
import { groupByDue } from './due-groups.ts';
import { LinesSkeleton } from '../../components/lines-skeleton.tsx';
import { useMyTasks } from './use-my-tasks.ts';

export function MyWorkPage() {
  const { t } = useTranslation();
  const today = useFormatters().today();
  const openCreateTask = useCreateTask();
  const { items, error, retry, hasMore, isLoadingMore, loadMore } = useMyTasks();

  function renderTasks() {
    if (error && !items) return <PageError error={error} reset={retry} />;
    if (!items) return <LinesSkeleton />;
    if (items.length === 0) {
      return (
        <MessageState
          title={t('myWork.emptyTitle')}
          description={t('myWork.emptyDescription')}
          action={<Button onClick={() => openCreateTask()}>{t('tasks.create')}</Button>}
        />
      );
    }
    return (
      <div className="flex flex-col gap-6">
        {groupByDue(items, today).map(({ group, tasks }) => (
          <section key={group}>
            <h2 className="flex gap-2 pb-1 font-semibold">
              {t(`myWork.groups.${group}`)}
              <span className="font-normal text-ink-muted tabular-nums">{tasks.length}</span>
            </h2>
            <ul className="border-t border-line">
              {tasks.map((task) => (
                <TaskLine key={task.id} task={task} />
              ))}
            </ul>
          </section>
        ))}
        {hasMore && (
          <Button isBusy={isLoadingMore} onClick={loadMore} className="self-center">
            {t('common.showMore')}
          </Button>
        )}
      </div>
    );
  }

  return (
    <>
      <PageHeader title={t('navigation.myWork')} description={t('myWork.description')} />
      {renderTasks()}
    </>
  );
}
