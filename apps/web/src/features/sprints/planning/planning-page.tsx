/** Plans sprints: create them, fill them from the backlog, start and close them. */
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, iconSize, MessageState, Notice, Skeleton } from '@zensuite/ui';
import { useProject } from '../../../api/projects.ts';
import { openSprintsQuery } from '../../../api/sprints.ts';
import { PageError } from '../../../components/page-error.tsx';
import { useFormatters } from '../../../i18n/use-formatters.ts';
import { boardQuery } from '../../tasks/data/task-queries.ts';
import { FilterBar } from '../../tasks/filters/filter-bar.tsx';
import { toFilterText } from '../../tasks/filters/task-filter-values.ts';
import { useProjectView } from '../../tasks/views/use-project-view.ts';
import { SprintNavigation } from '../sprint-navigation.tsx';
import { suggestSprint } from '../suggest-sprint.ts';
import { PlanningLists } from './planning-lists.tsx';
import { UNPLANNED } from './planning-tasks.ts';
import { SprintFormDialog } from './sprint-form-dialog.tsx';

function PlanningSkeleton() {
  return (
    <div aria-busy className="grid flex-1 gap-6 pb-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Skeleton className="h-full min-h-60" />
      <Skeleton className="h-full min-h-60" />
    </div>
  );
}

export function PlanningPage() {
  const { t } = useTranslation();
  const format = useFormatters();
  const { projectKey, filters, change } = useProjectView();
  const project = useProject(projectKey);
  const [isCreating, setIsCreating] = useState(false);
  const canManage = project.permissions.manage;

  const sprints = useQuery(openSprintsQuery(projectKey));
  const sprintIds = sprints.data?.map(({ id }) => id).toSorted() ?? [];
  const tasks = useQuery({
    ...boardQuery(projectKey, { ...filters, sprint: toFilterText([UNPLANNED, ...sprintIds]) }),
    enabled: sprintIds.length > 0,
  });
  const error = sprints.error ?? tasks.error;

  const createButton = (variant: 'primary' | 'secondary') => (
    <Button
      variant={variant}
      icon={<Plus aria-hidden size={iconSize.small} />}
      onClick={() => setIsCreating(true)}
    >
      {t('sprints.create')}
    </Button>
  );

  function renderContent() {
    if (error && !(sprints.data && tasks.data)) {
      return (
        <PageError
          error={error}
          reset={() => void Promise.all([sprints.refetch(), tasks.refetch()])}
        />
      );
    }
    if (sprints.data?.length === 0) {
      return (
        <MessageState
          title={t('sprints.emptyTitle')}
          description={t(canManage ? 'sprints.emptyDescription' : 'sprints.emptyForMembers')}
          action={canManage && createButton('primary')}
        />
      );
    }
    if (!sprints.data || !tasks.data) return <PlanningSkeleton />;
    return (
      <>
        <FilterBar
          project={project}
          fixedFilter="sprint"
          filters={{ ...filters, sprint: undefined }}
          onFiltersChange={change}
        />
        {tasks.data.isTruncated && (
          <div className="pb-3">
            <Notice tone="warning">{t('views.truncated')}</Notice>
          </div>
        )}
        <PlanningLists project={project} sprints={sprints.data} tasks={tasks.data.tasks} />
      </>
    );
  }

  return (
    <>
      <SprintNavigation projectKey={projectKey}>
        {canManage && sprintIds.length > 0 && createButton('secondary')}
      </SprintNavigation>
      {renderContent()}
      {isCreating && (
        <SprintFormDialog
          projectKey={projectKey}
          initial={suggestSprint(project.sprints, format.today())}
          onClose={() => setIsCreating(false)}
        />
      )}
    </>
  );
}
