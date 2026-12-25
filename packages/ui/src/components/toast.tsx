/** Short confirmations at the bottom of the screen, announced to screen readers, with optional undo. */
import {
  createContext,
  lazy,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { ToastMessage, VisibleToast } from './toast-list.tsx';

const loadToastList = () => import('./toast-list.tsx');
const ToastList = lazy(async () => ({ default: (await loadToastList()).ToastList }));

const ToastContext = createContext<((message: ToastMessage) => void) | undefined>(undefined);

export function useToast() {
  const showToast = useContext(ToastContext);
  if (!showToast) throw new Error('useToast must be used inside ToastProvider.');
  return showToast;
}

type ToastProviderProps = { regionLabel: string; closeLabel: string; children: ReactNode };

export function ToastProvider({ children, ...labels }: ToastProviderProps) {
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

  // Ready before it is needed, since some messages say that the connection was lost.
  useEffect(() => void loadToastList(), []);

  return (
    <ToastContext value={showToast}>
      {children}
      <Suspense>
        {toasts.length > 0 && <ToastList {...{ toasts, ...labels }} onRemove={removeToast} />}
      </Suspense>
    </ToastContext>
  );
}
