import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CheckIcon } from './Icons';
import './toast.css';

interface ToastItem {
  id: number;
  message: string;
  tone: 'default' | 'success' | 'error';
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastContextValue {
  toast: (message: string, opts?: { tone?: ToastItem['tone']; actionLabel?: string; onAction?: () => void; duration?: number }) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

/** Lightweight toast provider with no animation library dependency. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const timers = useRef<number[]>([]);

  const remove = useCallback((id: number) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  }, []);

  const toast = useCallback<ToastContextValue['toast']>(
    (message, opts) => {
      const id = Date.now() + Math.random();
      setItems((prev) => [...prev.slice(-2), { id, message, tone: opts?.tone ?? 'default', actionLabel: opts?.actionLabel, onAction: opts?.onAction }]);
      const timer = window.setTimeout(() => remove(id), opts?.duration ?? 3200);
      timers.current.push(timer);
    },
    [remove],
  );

  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
    },
    [],
  );

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {typeof document !== 'undefined' &&
        createPortal(
          <div className="toast-slot" role="status" aria-live="polite">
            {items.map((item) => (
              <div key={item.id} className={`toast toast--${item.tone}`}>
                <span className="toast__icon">{item.tone === 'success' ? <CheckIcon size={16} /> : null}</span>
                <span className="toast__message">{item.message}</span>
                {item.actionLabel && item.onAction && (
                  <button
                    type="button"
                    className="toast__action"
                    onClick={() => {
                      item.onAction?.();
                      remove(item.id);
                    }}
                  >
                    {item.actionLabel}
                  </button>
                )}
              </div>
            ))}
          </div>,
          document.body,
        )}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
