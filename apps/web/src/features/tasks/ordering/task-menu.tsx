/** Actions for one task in a list. Holds the alternative to every drag. */
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowRightLeft,
  ArrowUp,
  ArrowUpToLine,
  Ellipsis,
  type LucideIcon,
} from 'lucide-react';
import { memo, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { TaskSummary } from '@zensuite/contracts';
import { IconButton, iconSize, Menu, MenuItem, MenuSeparator, Submenu } from '@zensuite/ui';
import { TaskActionItems } from '../components/task-action-items.tsx';
import { useDragArea } from './drag-area-context.ts';
import type { MoveStep } from './task-places.ts';

const steps: { step: MoveStep; icon: LucideIcon }[] = [
  { step: 'top', icon: ArrowUpToLine },
  { step: 'up', icon: ArrowUp },
  { step: 'down', icon: ArrowDown },
  { step: 'bottom', icon: ArrowDownToLine },
];

/** Pressing inside the menu must not start dragging the card it belongs to. */
const keepFromCard = (event: SyntheticEvent) => event.stopPropagation();

type TaskMenuProps = { task: TaskSummary; listId: string };

export const TaskMenu = memo(function TaskMenu({ task, listId }: TaskMenuProps) {
  const { t } = useTranslation();
  return (
    <div onMouseDown={keepFromCard} onTouchStart={keepFromCard}>
      <Menu
        trigger={
          <IconButton
            label={t('tasks.actionsFor', { key: task.key })}
            icon={<Ellipsis aria-hidden size={iconSize.small} />}
            className="relative z-1 size-7 pointer-coarse:size-9"
          />
        }
      >
        <MoveItems task={task} listId={listId} />
        <TaskActionItems task={task} />
      </Menu>
    </div>
  );
});

/** Drawn only while the menu is open, so closed menus do not follow a drag. */
function MoveItems({ task, listId }: TaskMenuProps) {
  const { t } = useTranslation();
  const { canMove, targetsFrom, moveToList, moveStep } = useDragArea();
  if (!canMove) return null;
  return (
    <>
      <Submenu
        label={t('tasks.moveTo')}
        icon={<ArrowRightLeft aria-hidden size={iconSize.small} />}
      >
        {targetsFrom(listId).map((target) => (
          <MenuItem
            key={target.listId}
            disabled={target.listId === listId}
            onSelect={() => moveToList(task.key, target.listId)}
          >
            {target.label}
          </MenuItem>
        ))}
      </Submenu>
      {steps.map(({ step, icon: Icon }) => (
        <MenuItem
          key={step}
          icon={<Icon aria-hidden size={iconSize.small} />}
          onSelect={() => moveStep(task.key, step)}
        >
          {t(`tasks.moveSteps.${step}`)}
        </MenuItem>
      ))}
      <MenuSeparator />
    </>
  );
}
