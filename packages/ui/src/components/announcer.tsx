/** Tells screen reader users about changes they cannot see, such as a task that moved. */
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

const AnnouncerContext = createContext<((text: string) => void) | undefined>(undefined);

export function useAnnounce() {
  const announce = useContext(AnnouncerContext);
  if (!announce) throw new Error('useAnnounce must be used inside AnnouncerProvider.');
  return announce;
}

export function AnnouncerProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState({ text: '', id: 0 });
  const announce = useCallback((text: string) => {
    setMessage(({ id }) => ({ text, id: id + 1 }));
  }, []);

  return (
    <AnnouncerContext value={announce}>
      {children}
      <div aria-live="polite" className="sr-only">
        {/* A new element is announced even when its text repeats the one before. */}
        <span key={message.id}>{message.text}</span>
      </div>
    </AnnouncerContext>
  );
}
