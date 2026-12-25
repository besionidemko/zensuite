/** An open task with everything about it, in the side panel or on its own page. */
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import clsx from 'clsx';
import { Ellipsis, FolderInput } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { ProjectDetail, TaskDetail } from '@zensuite/contracts';
import { IconButton, iconSize, Menu, MenuItem, Skeleton } from '@zensuite/ui';
import { apiErrorCodeOf } from '../../../api/api-error.ts';
import { projectQuery } from '../../../api/projects.ts';
import { PageError } from '../../../components/page-error.tsx';
import { PageNotFound } from '../../../components/page-not-found.tsx';
import { TaskActionItems } from '../components/task-action-items.tsx';
import { TypeIcon } from '../components/task-icons.tsx';
import type { TaskChanges } from '../data/preview-changes.ts';
import { useChangeTask } from '../data/task-mutations.ts';
import { taskQuery } from '../data/task-queries.ts';
import { MoveToProjectDialog } from './move-to-project-dialog.tsx';
import { TaskAttachments } from './task-attachments.tsx';
import { TaskChecklist } from './task-checklist.tsx';
import { TaskDescription } from './task-description.tsx';
import { TaskDiscussion } from './task-discussion.tsx';
import { TaskFields } from './task-fields.tsx';
import { TaskChildren, TaskRelations } from './task-relations.tsx';
import { TaskTitle } from './task-title.tsx';
import { TrashedNotice } from './trashed-notice.tsx';
import { WatchButton } from './watch-button.tsx';

type TaskViewProps = {
  taskKey: string;
  isFullPage?: boolean;
  /** Buttons that belong to the place the task is shown in, such as closing the panel. */
  controls?: ReactNode;
  onDeleted: () => void;
};

type LoadedTaskProps = Omit<TaskViewProps, 'taskKey'> & {
  task: TaskDetail;
  project: ProjectDetail;
};

function TaskHeader({ task, project, isFullPage = false, controls, onDeleted }: LoadedTaskProps) {
  const { t } = useTranslation();
  const [isMoving, setIsMoving] = useState(false);
  return (
    <div className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-4">
      <TypeIcon type={task.type} label={t(`tasks.types.${task.type}`)} />
      <span className="shrink-0 tabular-nums">{task.key}</span>
      <Link
        to="/projects/$projectKey/board"
        params={{ projectKey: project.key }}
        className="min-w-0 truncate text-ink-muted hover:underline"
      >
        {project.name}
      </Link>
      <div className="ml-auto flex items-center">
        <WatchButton task={task} />
        <Menu
          trigger={
            <IconButton
              label={t('tasks.actionsFor', { key: task.key })}
              icon={<Ellipsis aria-hidden size={iconSize.medium} />}
            />
          }
        >
          {project.permissions.editTasks && !task.deletedAt && (
            <MenuItem
              icon={<FolderInput aria-hidden size={iconSize.small} />}
              onSelect={() => setIsMoving(true)}
            >
              {t('tasks.moveToProject')}
            </MenuItem>
          )}
          <TaskActionItems task={task} isFullPage={isFullPage} onDeleted={onDeleted} />
        </Menu>
        {controls}
      </div>
      {isMoving && <MoveToProjectDialog task={task} onClose={() => setIsMoving(false)} />}
    </div>
  );
}

function LoadedTask(props: LoadedTaskProps) {
  const { task, project, isFullPage = false } = props;
  const { mutate: changeTask } = useChangeTask();
  const canEdit = project.permissions.editTasks && !task.deletedAt;
  const change = (changes: TaskChanges) => changeTask({ task, changes });
  const shownProject = canEdit
    ? project
    : { ...project, permissions: { ...project.permissions, editTasks: false } };
  const people = project.members;

  return (
    <>
      <TaskHeader {...props} />
      <div className={clsx('min-h-0 flex-1 overflow-y-auto p-4', isFullPage && 'md:px-0')}>
        {task.deletedAt && <TrashedNotice task={task} canRestore={project.permissions.editTasks} />}
        <div className={clsx('flex flex-col gap-5', isFullPage && 'lg:flex-row-reverse lg:gap-10')}>
          {isFullPage && (
            <div className="hidden w-80 shrink-0 lg:block">
              <TaskFields task={task} project={shownProject} onChange={change} />
            </div>
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-5">
            <TaskTitle title={task.title} canEdit={canEdit} onChange={change} />
            <div className={clsx(isFullPage && 'lg:hidden')}>
              <TaskFields task={task} project={shownProject} onChange={change} />
            </div>
            <TaskDescription task={task} people={people} canEdit={canEdit} />
            <TaskChecklist task={task} canEdit={canEdit} />
            <TaskChildren task={task} canEdit={canEdit} />
            <TaskRelations task={task} canEdit={canEdit} />
            <TaskAttachments task={task} canEdit={canEdit} />
            <TaskDiscussion task={task} people={people} />
          </div>
        </div>
      </div>
    </>
  );
}

export function TaskView({ taskKey, controls, ...viewProps }: TaskViewProps) {
  const task = useQuery(taskQuery(taskKey));
  const project = useQuery({
    ...projectQuery(task.data?.projectKey ?? ''),
    enabled: task.data !== undefined,
  });
  const error = task.data ? !project.data && project.error : task.error;

  if (error) {
    return (
      <>
        <div className="flex h-14 items-center justify-end px-4">{controls}</div>
        {apiErrorCodeOf(error) === 'not_found' ? (
          <PageNotFound />
        ) : (
          <PageError error={error} reset={() => void (task.data ? project : task).refetch()} />
        )}
      </>
    );
  }
  if (!task.data || !project.data) {
    return (
      <div aria-busy className="flex flex-col gap-4 p-4">
        <div className="flex h-8 items-center justify-between">
          <Skeleton className="h-4 w-32" />
          {controls}
        </div>
        <Skeleton className="h-7 w-4/5" />
        <Skeleton className="h-40" />
        <Skeleton className="h-24" />
      </div>
    );
  }
  return <LoadedTask {...viewProps} controls={controls} task={task.data} project={project.data} />;
}
