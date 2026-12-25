/** Finds anything and goes anywhere from the keyboard. */
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { Command } from 'cmdk';
import { Keyboard, MessageSquare, Plus, Search } from 'lucide-react';
import { useDeferredValue, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { SearchResults } from '@zensuite/contracts';
import { Avatar, ColorDot, iconSize, ModalPanel } from '@zensuite/ui';
import { fetchData } from '../../api/api-client.ts';
import { apiErrorCodeOf } from '../../api/api-error.ts';
import { useCurrentUser } from '../../api/current-user.ts';
import { projectsQuery } from '../../api/projects.ts';
import { navigationFor } from '../../shell/navigation-items.ts';
import { StatusIcon } from '../tasks/components/task-icons.tsx';
import { useCreateTask } from '../tasks/create/create-task-context.ts';
import { PaletteGroup, type PaletteEntry } from './palette-group.tsx';

type CommandPaletteProps = { onClose: () => void; onShowShortcuts: () => void };

const matches = (label: string, text: string) =>
  label.toLocaleLowerCase().includes(text.toLocaleLowerCase());

/** Commands and places, which are known here and need no search on the server. */
function useCommands({ onShowShortcuts }: Pick<CommandPaletteProps, 'onShowShortcuts'>) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const openCreateTask = useCreateTask();
  const { work, settings } = navigationFor(useCurrentUser().capabilities);

  const actions: PaletteEntry[] = [
    {
      id: 'create-task',
      label: t('tasks.create'),
      icon: <Plus aria-hidden size={iconSize.small} />,
      run: () => openCreateTask(),
    },
    {
      id: 'shortcuts',
      label: t('shortcuts.title'),
      icon: <Keyboard aria-hidden size={iconSize.small} />,
      run: onShowShortcuts,
    },
  ];
  const places: PaletteEntry[] = [...work, ...settings].map(({ labelKey, to, icon: Icon }) => ({
    id: `place:${to}`,
    label: t(`navigation.${labelKey}`),
    icon: <Icon aria-hidden size={iconSize.small} />,
    run: () => void navigate({ to }),
  }));
  return { actions, places };
}

function useFoundEntries(results: SearchResults | undefined) {
  const navigate = useNavigate();
  const openTask = (taskKey: string) =>
    void navigate({ to: '.', search: (search) => ({ ...search, task: taskKey }) });

  const tasks: PaletteEntry[] = (results?.tasks ?? []).map(({ key, title, status }) => ({
    id: `task:${key}`,
    label: title,
    detail: key,
    icon: <StatusIcon category={status.category} label={status.name} />,
    run: () => openTask(key),
  }));
  const comments: PaletteEntry[] = (results?.comments ?? []).map((comment, index) => ({
    id: `comment:${String(index)}`,
    label: comment.excerpt,
    detail: comment.taskKey,
    icon: <MessageSquare aria-hidden size={iconSize.small} />,
    run: () => openTask(comment.taskKey),
  }));
  const people: PaletteEntry[] = (results?.people ?? []).map(({ id, fullName, email }) => ({
    id: `person:${id}`,
    label: fullName,
    detail: email,
    icon: <Avatar fullName={fullName} size="small" />,
    run: () => void navigate({ to: '/people', search: { search: email } }),
  }));
  return { tasks, comments, people };
}

export function CommandPalette({ onClose, onShowShortcuts }: CommandPaletteProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [typed, setTyped] = useState('');
  const text = useDeferredValue(typed.trim());
  const { data: ownProjects = [] } = useQuery(projectsQuery);
  const { data, error, isFetching } = useQuery({
    queryKey: ['search', text],
    queryFn: ({ signal }) => fetchData<SearchResults>('/search', { query: { text }, signal }),
    enabled: text !== '',
    placeholderData: keepPreviousData,
  });
  const results = text ? data : undefined;
  const { actions, places } = useCommands({ onShowShortcuts });
  const { tasks, comments, people } = useFoundEntries(results);
  const projects = (results?.projects ?? (text ? [] : ownProjects)).map(
    ({ key, name, color }): PaletteEntry => ({
      id: `project:${key}`,
      label: name,
      detail: key,
      icon: <ColorDot color={color} />,
      run: () => void navigate({ to: '/projects/$projectKey/board', params: { projectKey: key } }),
    }),
  );
  const isMatch = ({ label }: PaletteEntry) => matches(label, text);
  const groups = [
    { heading: t('palette.tasks'), entries: tasks },
    { heading: t('navigation.projects'), entries: projects },
    { heading: t('palette.actions'), entries: actions.filter(isMatch) },
    { heading: t('palette.places'), entries: places.filter(isMatch) },
    { heading: t('navigation.people'), entries: people },
    { heading: t('tasks.comments'), entries: comments },
  ];

  function choose(entry: PaletteEntry) {
    onClose();
    entry.run();
  }

  return (
    <ModalPanel
      title={t('palette.title')}
      onClose={onClose}
      className="inset-x-4 top-[12dvh] mx-auto max-w-xl animate-appear overflow-hidden rounded-lg border"
    >
      <Command shouldFilter={false} label={t('palette.title')}>
        <div className="flex items-center gap-2 border-b border-line px-4">
          <Search aria-hidden size={iconSize.small} className="shrink-0 text-ink-muted" />
          <Command.Input
            autoFocus
            value={typed}
            onValueChange={setTyped}
            placeholder={t('palette.placeholder')}
            className="h-12 flex-1 bg-transparent text-lg outline-none placeholder:text-ink-muted"
          />
        </div>
        <Command.List label={t('palette.results')} className="max-h-[60dvh] overflow-y-auto p-2">
          {error && text ? (
            <p role="alert" className="px-2 py-4 text-danger-ink">
              {t(`errors.${apiErrorCodeOf(error)}`)}
            </p>
          ) : (
            <Command.Empty className="px-2 py-4 text-ink-muted">
              {t(isFetching ? 'common.loading' : 'palette.nothingFound', { text })}
            </Command.Empty>
          )}
          {groups.map((group) => (
            <PaletteGroup key={group.heading} {...group} onChoose={choose} />
          ))}
        </Command.List>
      </Command>
    </ModalPanel>
  );
}
