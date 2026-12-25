/** Short confirmations at the bottom of the screen, announced to screen readers, with optional undo. */
import { X } from 'lucide-react';
import { Toast as RadixToast } from 'radix-ui';
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { iconSize } from '../icon-size.ts';

const VISIBLE_MILLISECONDS = 7000;

export type ToastMessage = {
  text: string;
  tone?: 'neutral' | 'danger';
  action?: { label: string; onSelect: () => void };
};

type VisibleToast = ToastMessage & { id: number };

const ToastContext = createContext<((message: ToastMessage) => void) | undefined>(undefined);

export function useToast() {
  const showToast = useContext(ToastContext);
  if (!showToast) throw new Error('useToast must be used inside ToastProvider.');
  return showToast;
}

type ToastProviderProps = { regionLabel: string; closeLabel: string; children: ReactNode };

export function ToastProvider({ regionLabel, closeLabel, children }: ToastProviderProps) {
  const [toasts, setToasts] = useState<VisibleToast[]>([]);
  const nextId = useRef(0);

  const showToast = useCallback((message: ToastMessage) => {
    nextId.current += 1;
    const id = nextId.current;
    setToasts((current) => [...current, { ...message, id }]);
  }, []);
  const removeToast = (id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  };

  return (
    <ToastContext value={showToast}>
      <RadixToast.Provider label={regionLabel} duration={VISIBLE_MILLISECONDS}>
        {children}
        {toasts.map((toast) => (
          <ToastItem
            key={toast.id}
            toast={toast}
            closeLabel={closeLabel}
            onRemove={() => removeToast(toast.id)}
          />
        ))}
        <RadixToast.Viewport className="fixed inset-x-4 bottom-4 z-50 flex flex-col gap-2 outline-none sm:left-auto sm:w-96" />
      </RadixToast.Provider>
    </ToastContext>
  );
}

type ToastItemProps = { toast: VisibleToast; closeLabel: string; onRemove: () => void };

function ToastItem({ toast, closeLabel, onRemove }: ToastItemProps) {
  return (
    <RadixToast.Root
      type={toast.tone === 'danger' ? 'foreground' : 'background'}
      onOpenChange={(open) => !open && onRemove()}
      className="flex animate-appear items-center gap-3 rounded-md bg-surface-inverse py-2 pr-2 pl-4 text-ink-inverse shadow-overlay"
    >
      <RadixToast.Description className="min-w-0 flex-1 break-words">
        {toast.text}
      </RadixToast.Description>
      {toast.action && (
        <RadixToast.Action
          altText={toast.action.label}
          onClick={toast.action.onSelect}
          className="h-8 shrink-0 rounded-sm px-2 font-semibold underline underline-offset-2"
        >
          {toast.action.label}
        </RadixToast.Action>
      )}
      <RadixToast.Close
        aria-label={closeLabel}
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-sm"
      >
        <X aria-hidden size={iconSize.small} />
      </RadixToast.Close>
    </RadixToast.Root>
  );
}
