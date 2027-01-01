/** Finds one colleague in the whole company by name or email. */
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ChevronDown, X } from 'lucide-react';
import { useDeferredValue, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Page, Person, PersonReference } from '@zensuite/contracts';
import { Avatar, Button, IconButton, iconSize, Picker } from '@zensuite/ui';
import { fetchData } from '../api/api-client.ts';

type PersonFieldProps = {
  label: string;
  person?: PersonReference | undefined;
  /** People who are already chosen elsewhere. */
  excludedIds?: readonly string[];
  /** Shown while nobody is chosen. */
  placeholder?: string;
  onChange: (person: PersonReference) => void;
  /** Goes back to nobody, which `placeholder` describes. */
  onClear?: () => void;
};

function useFoundPeople(text: string, excludedIds: readonly string[]) {
  const search = useDeferredValue(text.trim());
  const { data } = useQuery({
    queryKey: ['people', 'picker', search],
    queryFn: ({ signal }) =>
      fetchData<Page<Person>>('/people', { query: { search: search || undefined }, signal }),
    placeholderData: keepPreviousData,
  });
  return data?.items.filter(({ id }) => !excludedIds.includes(id));
}

export function PersonField({
  label,
  person,
  excludedIds = [],
  placeholder = '',
  onChange,
  onClear,
}: PersonFieldProps) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const found = useFoundPeople(text, excludedIds);
  const people = found ?? [];
  const value = person?.fullName ?? placeholder;

  return (
    <div className="flex flex-col items-start gap-1.5">
      <span aria-hidden className="font-medium">
        {label}
      </span>
      <div className="flex items-center gap-1">
        <Picker
          label={label}
          options={people.map(({ id, fullName }) => ({
            value: id,
            label: fullName,
            icon: <Avatar fullName={fullName} size="small" />,
          }))}
          selected={person ? [person.id] : []}
          searchLabel={t('people.search')}
          emptyText={found ? t('people.emptyTitle') : t('common.loading')}
          onSearch={setText}
          onChange={(id) => {
            const chosen = people.find((candidate) => candidate.id === id);
            if (chosen) onChange({ id: chosen.id, fullName: chosen.fullName });
          }}
          trigger={
            <Button
              aria-label={t('tasks.fieldValue', {
                field: label,
                value,
              })}
            >
              {person && <Avatar fullName={person.fullName} size="small" />}
              {value}
              <ChevronDown aria-hidden size={iconSize.small} className="text-ink-muted" />
            </Button>
          }
        />
        {person && onClear && (
          <IconButton
            label={placeholder}
            icon={<X aria-hidden size={iconSize.small} />}
            onClick={onClear}
          />
        )}
      </div>
    </div>
  );
}
