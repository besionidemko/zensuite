/** Tasks inside this one, and tasks it blocks, waits for, relates to or repeats. */
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { relationKinds, taskTypes, type RelationKind, type TaskDetail } from '@zensuite/contracts';
import { Button, iconSize, Select } from '@zensuite/ui';
import { useCreateTask } from '../create/create-task-context.ts';
import { LinkedTask } from './linked-task.tsx';
import { SectionTitle } from './section-title.tsx';
import { useRelations } from './task-parts-api.ts';
import { TaskSearchField } from './task-search-field.tsx';

/** Tasks and bugs are the smallest kinds of work, so nothing goes below them. */
const typesWithChildren = taskTypes.filter((type) => type !== 'task' && type !== 'bug');

type TaskRelationsProps = { task: TaskDetail; canEdit: boolean };

export function TaskChildren({ task, canEdit }: TaskRelationsProps) {
  const { t } = useTranslation();
  const openCreateTask = useCreateTask();
  const canHaveChildren = typesWithChildren.some((type) => type === task.type);
  if (task.children.length === 0 && !(canHaveChildren && canEdit)) return null;

  return (
    <section>
      <SectionTitle
        title={t('tasks.children')}
        {...(task.children.length > 0 && { detail: task.children.length })}
        action={
          canEdit &&
          canHaveChildren && (
            <Button
              variant="quiet"
              icon={<Plus aria-hidden size={iconSize.small} />}
              onClick={() => openCreateTask({ projectKey: task.projectKey, parentKey: task.key })}
            >
              {t('common.add')}
            </Button>
          )
        }
      />
      <ul>
        {task.children.map((child) => (
          <LinkedTask key={child.key} task={child} />
        ))}
      </ul>
    </section>
  );
}

export function TaskRelations({ task, canEdit }: TaskRelationsProps) {
  const { t } = useTranslation();
  const { add, remove } = useRelations(task.key);
  const [kind, setKind] = useState<RelationKind>('relates_to');
  if (task.relations.length === 0 && !canEdit) return null;
  const usedKinds = relationKinds.filter((name) => task.relations.some((one) => one.kind === name));

  return (
    <section>
      <SectionTitle title={t('relations.title')} />
      {usedKinds.map((name) => (
        <div key={name} className="pb-1">
          <h3 className="text-sm text-ink-muted">{t(`relations.kinds.${name}`)}</h3>
          <ul>
            {task.relations
              .filter((relation) => relation.kind === name)
              .map((relation) => (
                <LinkedTask
                  key={relation.id}
                  task={relation.task}
                  onRemove={canEdit ? () => remove.mutate(relation.id) : undefined}
                />
              ))}
          </ul>
        </div>
      ))}
      {canEdit && (
        <div className="flex gap-2 pt-1">
          <Select
            aria-label={t('relations.kind')}
            value={kind}
            options={relationKinds.map((name) => ({
              value: name,
              label: t(`relations.kinds.${name}`),
            }))}
            onValueChange={setKind}
            className="max-w-44"
          />
          <TaskSearchField
            label={t('relations.add')}
            excludedKeys={[task.key]}
            onChoose={(taskKey) => add.mutate({ kind, taskKey })}
            trigger={<Button isBusy={add.isPending}>{t('relations.add')}</Button>}
          />
        </div>
      )}
    </section>
  );
}
