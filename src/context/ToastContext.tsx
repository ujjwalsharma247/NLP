import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react';

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
}

interface ToastContextValue {
  showToast: (type: ToastType, title: string, message?: string) => void;
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  warning: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const ICONS = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

const STYLES = {
  success: 'bg-[#FFFFFF] dark:bg-[#242D29] border-[#3C8967]/35 text-[#202923] dark:text-[#F1F3EF]',
  error: 'bg-[#FFFFFF] dark:bg-[#242D29] border-[#C65C55]/40 text-[#202923] dark:text-[#F1F3EF]',
  warning: 'bg-[#FFFFFF] dark:bg-[#242D29] border-[#D49A45]/40 text-[#202923] dark:text-[#F1F3EF]',
  info: 'bg-[#FFFFFF] dark:bg-[#242D29] border-[#4E8B78]/40 text-[#202923] dark:text-[#F1F3EF]',
};

const ICON_STYLES = {
  success: 'text-[#3C8967] dark:text-[#62B18C]',
  error: 'text-[#C65C55] dark:text-[#E07A73]',
  warning: 'text-[#D49A45] dark:text-[#E0AC5B]',
  info: 'text-[#4E8B78] dark:text-[#78A891]',
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((type: ToastType, title: string, message?: string) => {
    const id = Math.random().toString(36).substring(2);
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const success = useCallback((title: string, msg?: string) => showToast('success', title, msg), [showToast]);
  const error = useCallback((title: string, msg?: string) => showToast('error', title, msg), [showToast]);
  const warning = useCallback((title: string, msg?: string) => showToast('warning', title, msg), [showToast]);
  const info = useCallback((title: string, msg?: string) => showToast('info', title, msg), [showToast]);

  return (
    <ToastContext.Provider value={{ showToast, success, error, warning, info }}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-80 max-w-[calc(100vw-2rem)]">
        {toasts.map((toast) => {
          const Icon = ICONS[toast.type];
          return (
            <div
              key={toast.id}
              className={`flex items-start gap-3 p-3.5 rounded-xl border shadow-lg animate-fade-in ${STYLES[toast.type]}`}
            >
              <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${ICON_STYLES[toast.type]}`} />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm">{toast.title}</p>
                {toast.message && <p className="text-xs text-[var(--text-secondary)] mt-0.5">{toast.message}</p>}
              </div>
              <button
                onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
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
