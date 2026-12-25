/** Lets people move tasks between and within the lists inside it, by dragging or from a menu. */
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { TaskSummary } from '@zensuite/contracts';
import { DragAreaContext, type DropListHandle, type MoveTarget } from './drag-area-context.ts';
import {
  findListOf,
  moveToPosition,
  positionAfterStep,
  type DropPosition,
  type MoveStep,
  type TaskLists,
  type TaskMove,
} from './task-places.ts';
import { usePointerPlace, type ScreenPoint } from './use-pointer-place.ts';

/** A click may tremble a little; a finger resting on a card means it wants to move it. */
const mouseOptions = { activationConstraint: { distance: 5 } };
const touchOptions = { activationConstraint: { delay: 250, tolerance: 8 } };

/** The app announces finished moves itself, in the person's language. */
const silentAnnouncements = {
  onDragStart: () => undefined,
  onDragOver: () => undefined,
  onDragEnd: () => undefined,
  onDragCancel: () => undefined,
};

type TaskDragAreaProps = {
  lists: TaskLists;
  canMove: boolean;
  /** Where else a task of this list can go, for the menu. */
  targetsFrom: (listId: string) => MoveTarget[];
  onMove: (move: TaskMove) => void;
  renderDragged: (task: TaskSummary) => ReactNode;
  children: ReactNode;
};

/** Steps through the lists in reading order until one has something to focus. */
function focusNextList(
  lists: TaskLists,
  handles: ReadonlyMap<string, DropListHandle>,
  { listId, index, direction }: { listId: string; index: number; direction: -1 | 1 },
) {
  const listIds = [...lists.keys()];
  for (let at = listIds.indexOf(listId) + direction; at in listIds; at += direction) {
    const nextId = listIds[at] ?? '';
    const length = lists.get(nextId)?.length ?? 0;
    if (length === 0) continue;
    handles.get(nextId)?.focusAt(Math.min(index, length - 1));
    return;
  }
}

function findPosition(
  handles: ReadonlyMap<string, DropListHandle>,
  point: ScreenPoint | null,
): DropPosition | undefined {
  if (!point) return undefined;
  for (const [listId, handle] of handles) {
    const index = handle.indexAt(point);
    if (index !== undefined) return { listId, index };
  }
  return undefined;
}

export function TaskDragArea({
  lists,
  canMove,
  targetsFrom,
  onMove,
  renderDragged,
  children,
}: TaskDragAreaProps) {
  const { t } = useTranslation();
  const handles = useRef(new Map<string, DropListHandle>());
  const pointer = usePointerPlace();
  const [activeKey, setActiveKey] = useState<string>();
  const [dropPosition, setDropPosition] = useState<DropPosition>();
  const sensors = useSensors(
    useSensor(MouseSensor, mouseOptions),
    useSensor(TouchSensor, touchOptions),
  );

  function moveTo(taskKey: string, position: DropPosition | undefined) {
    const move = position && moveToPosition(lists, taskKey, position);
    if (move) onMove(move);
  }

  function showDropPosition() {
    const next = findPosition(handles.current, pointer.current);
    // Most movements stay between the same two tasks and change nothing on screen.
    setDropPosition((current) =>
      current?.listId === next?.listId && current?.index === next?.index ? current : next,
    );
  }

  function stopDragging() {
    setActiveKey(undefined);
    setDropPosition(undefined);
  }

  const area = useMemo(
    () => ({
      canMove,
      activeKey,
      dropPosition,
      targetsFrom,
      registerList: (listId: string, handle: DropListHandle) => {
        handles.current.set(listId, handle);
        return () => handles.current.delete(listId);
      },
      focusBeside: (listId: string, index: number, direction: -1 | 1) =>
        focusNextList(lists, handles.current, { listId, index, direction }),
      moveStep: (taskKey: string, step: MoveStep) =>
        moveTo(taskKey, positionAfterStep(lists, taskKey, step)),
      moveToList: (taskKey: string, listId: string) => moveTo(taskKey, { listId, index: 0 }),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- moveTo only reads the values listed
    [canMove, activeKey, dropPosition, targetsFrom, lists, onMove],
  );
  const activeTask = activeKey && findListOf(lists, activeKey)?.task;

  return (
    <DragAreaContext value={area}>
      <DndContext
        sensors={sensors}
        collisionDetection={pointerWithin}
        accessibility={{
          announcements: silentAnnouncements,
          screenReaderInstructions: { draggable: t('board.moveHelp') },
        }}
        onDragStart={({ active }) => setActiveKey(String(active.id))}
        onDragMove={showDropPosition}
        onDragCancel={stopDragging}
        onDragEnd={({ active }) => {
          // What is on screen can be a moment behind someone who drops quickly.
          moveTo(String(active.id), findPosition(handles.current, pointer.current));
          stopDragging();
        }}
      >
        {children}
        <DragOverlay dropAnimation={null}>
          {activeTask && <div className="cursor-grabbing">{renderDragged(activeTask)}</div>}
        </DragOverlay>
      </DndContext>
    </DragAreaContext>
  );
}
