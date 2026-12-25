/** Finds a task by its key or by words, to link it to the open one. */
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useDeferredValue, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { SearchResults } from '@zensuite/contracts';
import { Picker } from '@zensuite/ui';
import { fetchData } from '../../../api/api-client.ts';
import { StatusIcon } from '../components/task-icons.tsx';

type TaskSearchFieldProps = {
  label: string;
  trigger: ReactNode;
  excludedKeys: readonly string[];
  onChoose: (taskKey: string) => void;
};

export function TaskSearchField({ label, trigger, excludedKeys, onChoose }: TaskSearchFieldProps) {
  const { t } = useTranslation();
  const [typed, setTyped] = useState('');
  const text = useDeferredValue(typed.trim());
  const { data } = useQuery({
    queryKey: ['search', text],
    queryFn: ({ signal }) => fetchData<SearchResults>('/search', { query: { text }, signal }),
    enabled: text !== '',
    placeholderData: keepPreviousData,
  });
  const found = text ? (data?.tasks ?? []) : [];

  return (
    <Picker
      label={label}
      trigger={trigger}
      options={found
        .filter(({ key }) => !excludedKeys.includes(key))
        .map(({ key, title, status }) => ({
          value: key,
          label: `${key} ${title}`,
          icon: <StatusIcon category={status.category} label={status.name} />,
        }))}
      selected={[]}
      searchLabel={t('tasks.findTask')}
      emptyText={t(text ? 'common.nothingFound' : 'tasks.findTaskHelp')}
      onSearch={setTyped}
      onChange={onChoose}
    />
  );
}
