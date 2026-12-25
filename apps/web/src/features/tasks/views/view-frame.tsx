/** What every view of a project shares: its filters, and its loading, empty and error states. */
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { ProjectDetail } from '@zensuite/contracts';
import { Button, MessageState, Notice } from '@zensuite/ui';
import { PageError } from '../../../components/page-error.tsx';
import { useCreateTask } from '../create/create-task-context.ts';
import { FilterBar } from '../filters/filter-bar.tsx';
import { noFilters } from '../filters/task-filter-values.ts';
import { SavedViewsMenu } from '../saved-views/saved-views-menu.tsx';
import { useProjectView } from './use-project-view.ts';

type LoadedTasks<Data> = {
  data: Data | undefined;
  error: Error | null;
  retry: () => void;
  isEmpty: boolean;
  isTruncated?: boolean | undefined;
};

type ViewFrameProps<Data> = {
  project: ProjectDetail;
  loaded: LoadedTasks<Data>;
  /** Controls of this view, such as grouping. */
  controls?: ReactNode;
  skeleton: ReactNode;
  /** Calendars make sense without tasks; lists explain why they are empty. */
  showsEmpty?: boolean;
  children: (data: Data) => ReactNode;
};

function EmptyView({ project }: { project: ProjectDetail }) {
  const { t } = useTranslation();
  const { filters, change } = useProjectView();
  const openCreateTask = useCreateTask();
  if (Object.keys(filters).length > 0) {
    return (
      <MessageState
        title={t('views.noMatchTitle')}
        description={t('views.noMatchDescription')}
        action={<Button onClick={() => change(noFilters)}>{t('common.clearFilters')}</Button>}
      />
    );
  }
  return (
    <MessageState
      title={t('views.emptyTitle')}
      description={t('views.emptyDescription')}
      action={
        project.permissions.editTasks && (
          <Button variant="primary" onClick={() => openCreateTask({ projectKey: project.key })}>
            {t('tasks.create')}
          </Button>
        )
      }
    />
  );
}

export function ViewFrame<Data>({
  project,
  loaded,
  controls,
  skeleton,
  showsEmpty = false,
  children,
}: ViewFrameProps<Data>) {
  const { t } = useTranslation();
  const { filters, change } = useProjectView();
  const { data, error, retry, isEmpty, isTruncated } = loaded;

  function renderContent() {
    if (error && data === undefined) return <PageError error={error} reset={retry} />;
    if (data === undefined) return skeleton;
    return isEmpty && !showsEmpty ? <EmptyView project={project} /> : children(data);
  }

  return (
    <>
      <FilterBar project={project} filters={filters} onFiltersChange={change}>
        {controls}
        <SavedViewsMenu project={project} />
      </FilterBar>
      {isTruncated && (
        <div className="pb-3">
          <Notice tone="warning">{t('views.truncated')}</Notice>
        </div>
      )}
      {renderContent()}
    </>
  );
}
