/** First page of the day: my next tasks and hours, what waits for me, and what happened. */
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Button, buttonClasses, ColorDot } from '@zensuite/ui';
import type { ProjectSummary } from '@zensuite/contracts';
import { useCurrentUser } from '../../api/current-user.ts';
import { projectsQuery } from '../../api/projects.ts';
import { activeSprintsQuery } from '../../api/sprints.ts';
import { PageHeader } from '../../components/page-header.tsx';
import { useMyTasks } from '../my-work/use-my-tasks.ts';
import { NotificationList } from '../notifications/notification-list.tsx';
import { latestNotificationsQuery } from '../notifications/notifications-api.ts';
import { TaskLine } from '../tasks/components/task-line.tsx';
import { useCreateTask } from '../tasks/create/create-task-context.ts';
import { HomeSection } from './home-section.tsx';
import { SprintLinks } from './sprint-links.tsx';
import { WaitingApprovals, WeekHours } from './time-sections.tsx';

const SHOWN_TASKS = 8;
const SHOWN_PROJECTS = 6;
const SHOWN_NOTIFICATIONS = 5;

function ProjectLinks({ projects }: { projects: ProjectSummary[] }) {
  const { t } = useTranslation();
  return (
    <ul className="pt-1">
      {projects.map(({ id, key, name, color, openTaskCount }) => (
        <li key={id}>
          <Link
            to="/projects/$projectKey/board"
            params={{ projectKey: key }}
            className="flex h-control items-center gap-2.5 rounded-md px-2 transition-colors hover:bg-surface-hover"
          >
            <ColorDot color={color} />
            <span className="min-w-0 flex-1 truncate">{name}</span>
            <span className="text-sm text-ink-muted tabular-nums">
              {t('home.openTasks', { count: openTaskCount })}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function HomePage() {
  const { t } = useTranslation();
  const { fullName } = useCurrentUser();
  const openCreateTask = useCreateTask();
  const myTasks = useMyTasks();
  const projects = useQuery(projectsQuery);
  const sprints = useQuery(activeSprintsQuery);
  const notifications = useQuery(latestNotificationsQuery);
  const activeProjects = projects.data?.filter(({ status }) => status !== 'completed');

  return (
    <>
      <PageHeader title={t('home.title', { name: fullName.split(' ')[0] ?? fullName })} />
      <div className="grid grid-cols-1 gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <HomeSection
          title={t('home.myTasks')}
          link={
            <Link to="/my-work" className={buttonClasses('quiet')}>
              {t('home.allMyTasks')}
            </Link>
          }
          items={myTasks.items}
          error={myTasks.error}
          onRetry={myTasks.retry}
          empty={
            <>
              <p>{t('myWork.emptyDescription')}</p>
              <Button onClick={() => openCreateTask()}>{t('tasks.create')}</Button>
            </>
          }
        >
          {(tasks) => (
            <ul>
              {tasks.slice(0, SHOWN_TASKS).map((task) => (
                <TaskLine key={task.id} task={task} />
              ))}
            </ul>
          )}
        </HomeSection>
        <div className="flex flex-col gap-8">
          <WeekHours />
          <WaitingApprovals />
          <HomeSection
            title={t('home.sprints')}
            items={sprints.data}
            error={sprints.error}
            onRetry={() => void sprints.refetch()}
            empty={<p>{t('home.noSprints')}</p>}
          >
            {(items) => <SprintLinks sprints={items} />}
          </HomeSection>
          <HomeSection
            title={t('home.myProjects')}
            link={
              <Link to="/projects" className={buttonClasses('quiet')}>
                {t('home.allProjects')}
              </Link>
            }
            items={activeProjects}
            error={projects.error}
            onRetry={() => void projects.refetch()}
            empty={<p>{t('home.noProjects')}</p>}
          >
            {(items) => <ProjectLinks projects={items.slice(0, SHOWN_PROJECTS)} />}
          </HomeSection>
          <HomeSection
            title={t('home.recent')}
            items={notifications.data?.items}
            error={notifications.error}
            onRetry={() => void notifications.refetch()}
            empty={<p>{t('notifications.empty')}</p>}
          >
            {(items) => <NotificationList notifications={items.slice(0, SHOWN_NOTIFICATIONS)} />}
          </HomeSection>
        </div>
      </div>
    </>
  );
}
