/** The filters that offer a list of choices: their names and what can be chosen. */
import { useTranslation } from 'react-i18next';
import type { PickerOption } from '@zensuite/ui';
import { useTaskOptions, type ProjectChoices } from '../components/use-task-options.tsx';
import type { ChoiceFilter } from './task-filter-values.ts';

/** Stands for whoever is looking, so a shared view works for everyone. */
const ME = 'me';

export type FilterField = { name: ChoiceFilter; label: string; options: PickerOption<string>[] };

export function useFilterFields(project: ProjectChoices): FilterField[] {
  const { t } = useTranslation();
  const options = useTaskOptions(project);
  const me = { value: ME, label: t('tasks.me') };

  return [
    { name: 'status', label: t('tasks.fields.status'), options: options.status },
    {
      name: 'assignee',
      label: t('tasks.fields.assignee'),
      options: [me, options.nobody, ...options.person],
    },
    { name: 'priority', label: t('tasks.fields.priority'), options: options.priority },
    { name: 'type', label: t('tasks.fields.type'), options: options.type },
    {
      name: 'label',
      label: t('tasks.fields.labels'),
      options: [options.nothing, ...options.label],
    },
    { name: 'category', label: t('tasks.fields.category'), options: options.category },
    {
      name: 'reporter',
      label: t('tasks.fields.reporter'),
      options: [me, ...options.person],
    },
    {
      name: 'component',
      label: t('tasks.fields.component'),
      options: [options.nothing, ...options.component],
    },
    {
      name: 'sprint',
      label: t('tasks.fields.sprint'),
      options: [options.nothing, ...options.sprint],
    },
    {
      name: 'milestone',
      label: t('tasks.fields.milestone'),
      options: [options.nothing, ...options.milestone],
    },
  ];
}
