/** Accepts files dropped on an element and says when some are held over it. */
import { useState, type DragEvent } from 'react';

export function useFileDrop(isEnabled: boolean, onDrop: (files: FileList) => void) {
  const [isDraggedOver, setIsDraggedOver] = useState(false);
  const handlers = {
    onDragOver: (event: DragEvent) => {
      event.preventDefault();
      setIsDraggedOver(true);
    },
    onDragLeave: () => setIsDraggedOver(false),
    onDrop: (event: DragEvent) => {
      event.preventDefault();
      setIsDraggedOver(false);
      onDrop(event.dataTransfer.files);
    },
  };
  return { isDraggedOver, dropHandlers: isEnabled ? handlers : undefined };
}
