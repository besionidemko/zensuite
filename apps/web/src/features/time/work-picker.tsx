/** Chooses a task or a whole project. Starts with the person's own tasks, and searches from there. */
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useDeferredValue, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { ProjectSummary, RecordedWork, SearchResults, TaskLink } from '@zensuite/contracts';
import { ColorDot, Picker } from '@zensuite/ui';
import { fetchData } from '../../api/api-client.ts';
import { projectsQuery } from '../../api/projects.ts';
import { useMyTasks } from '../my-work/use-my-tasks.ts';
import { TypeIcon } from '../tasks/components/task-icons.tsx';
import { nameOfWork, projectKeyOf } from './work.ts';

const SHOWN_TASKS = 10;

type WorkPickerProps = {
  label: string;
  trigger: ReactNode;
  align?: 'start' | 'end';
  onChoose: (work: RecordedWork) => void;
};

type NamedProject = Pick<ProjectSummary, 'key' | 'name' | 'color'>;
type FoundTask = Pick<TaskLink, 'key' | 'title' | 'type'>;

function toWork(projects: NamedProject[], task: FoundTask): RecordedWork {
  const key = projectKeyOf(task.key);
  const project = projects.find((candidate) => candidate.key === key);
  // Admins also find tasks of projects they are not in, whose names are not loaded here.
  const { name, color } = project ?? { name: key, color: 'gray' as const };
  return {
    project: { key, name, color },
    task: { key: task.key, title: task.title, type: task.type },
  };
}

function useFoundWork(text: string) {
  const { data: projects = [] } = useQuery(projectsQuery);
  const myTasks = useMyTasks();
  const { data } = useQuery({
    queryKey: ['search', text],
    queryFn: ({ signal }) => fetchData<SearchResults>('/search', { query: { text }, signal }),
    enabled: text !== '',
    placeholderData: keepPreviousData,
  });
  const words = text.toLocaleLowerCase();
  const matchingProjects = projects.filter(({ key, name }) =>
    `${key} ${name}`.toLocaleLowerCase().includes(words),
  );
  const tasks: FoundTask[] = text ? (data?.tasks ?? []) : (myTasks.items ?? []);
  return [
    ...tasks.slice(0, SHOWN_TASKS).map((task) => toWork(projects, task)),
    ...matchingProjects.map(({ key, name, color }): RecordedWork => ({
      project: { key, name, color },
      task: null,
    })),
  ];
}

const valueOf = ({ project, task }: RecordedWork) => (task ? task.key : `project:${project.key}`);

export function WorkPicker({ label, trigger, align, onChoose }: WorkPickerProps) {
  const { t } = useTranslation();
  const [typed, setTyped] = useState('');
  const found = useFoundWork(useDeferredValue(typed.trim()));
  return (
    <Picker
      label={label}
      trigger={trigger}
      {...(align && { align })}
      options={found.map((work) => ({
        value: valueOf(work),
        label: nameOfWork(work),
        icon: work.task ? (
          <TypeIcon type={work.task.type} />
        ) : (
          <ColorDot color={work.project.color} />
        ),
      }))}
      selected={[]}
      searchLabel={t('time.findWork')}
      emptyText={t('common.nothingFound')}
      onSearch={setTyped}
      onChange={(value) => {
        const chosen = found.find((work) => valueOf(work) === value);
        setTyped('');
        if (chosen) onChoose(chosen);
      }}
    />
  );
}
