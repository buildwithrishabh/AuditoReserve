import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, X, AlertCircle } from 'lucide-react';

const ToastContext = createContext(null);

const TONE_META = {
  success: {
    icon: CheckCircle2,
    border: 'border-[var(--status-confirmed-border)]',
    bg: 'bg-[var(--surface-elevated)]',
    iconColor: 'text-[var(--status-confirmed-ink)]',
  },
  error: {
    icon: AlertCircle,
    border: 'border-[var(--status-cancelled-border)]',
    bg: 'bg-[var(--surface-elevated)]',
    iconColor: 'text-[var(--status-cancelled-ink)]',
  },
  warning: {
    icon: AlertTriangle,
    border: 'border-[var(--status-approved-border)]',
    bg: 'bg-[var(--surface-elevated)]',
    iconColor: 'text-[var(--status-approved-ink)]',
  },
  info: {
    icon: Info,
    border: 'border-[var(--status-pending-border)]',
    bg: 'bg-[var(--surface-elevated)]',
    iconColor: 'text-[var(--status-pending-ink)]',
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    ({ title, message, tone = 'info', duration = 4500 }) => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, message, tone }]);
      if (duration > 0) {
        window.setTimeout(() => dismiss(id), duration);
      }
      return id;
    },
    [dismiss]
  );

  const value = useMemo(
    () => ({
      showToast,
      dismiss,
      success: (message, title = 'Done') => showToast({ title, message, tone: 'success' }),
      error: (message, title = 'Action failed') => showToast({ title, message, tone: 'error', duration: 6000 }),
      warning: (message, title = 'Heads up') => showToast({ title, message, tone: 'warning', duration: 5500 }),
      info: (message, title = 'Update') => showToast({ title, message, tone: 'info' }),
    }),
    [showToast, dismiss]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed bottom-4 right-4 z-[80] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 sm:bottom-6 sm:right-6"
        aria-live="polite"
        aria-relevant="additions"
      >
        {toasts.map((toast) => {
          const meta = TONE_META[toast.tone] || TONE_META.info;
          const Icon = meta.icon;
          return (
            <div
              key={toast.id}
              role={toast.tone === 'error' ? 'alert' : 'status'}
              className={`pointer-events-auto animate-fade-in flex items-start gap-3 rounded-lg border px-4 py-3 shadow-[var(--shadow-md)] ${meta.bg} ${meta.border}`}
            >
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${meta.iconColor}`} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                {toast.title && (
                  <p className="text-sm font-semibold text-[var(--ink-primary)]">{toast.title}</p>
                )}
                {toast.message && (
                  <p className="mt-0.5 text-sm leading-snug text-[var(--ink-secondary)]">
                    {toast.message}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                className="shrink-0 rounded p-1 text-[var(--ink-tertiary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
