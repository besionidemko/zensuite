/** What lists and cards inside a drag area share with it. */
import { createContext, useContext } from 'react';
import type { DropPosition, MoveStep } from './task-places.ts';
import type { ScreenPoint } from './use-pointer-place.ts';

/** What a list offers the area around it. */
export type DropListHandle = {
  /** The position under a point on the screen, or nothing when the point is outside the list. */
  indexAt: (point: ScreenPoint) => number | undefined;
  focusAt: (index: number) => void;
};

export type MoveTarget = { listId: string; label: string };

type DragArea = {
  canMove: boolean;
  activeKey: string | undefined;
  dropPosition: DropPosition | undefined;
  registerList: (listId: string, handle: DropListHandle) => () => void;
  /** Moves keyboard focus to the same height in the list beside this one. */
  focusBeside: (listId: string, index: number, direction: -1 | 1) => void;
  moveStep: (taskKey: string, step: MoveStep) => void;
  moveToList: (taskKey: string, listId: string) => void;
  targetsFrom: (listId: string) => MoveTarget[];
};

export const DragAreaContext = createContext<DragArea | undefined>(undefined);

export function useDragArea() {
  const area = useContext(DragAreaContext);
  if (!area) throw new Error('This component must be used inside TaskDragArea.');
  return area;
}
