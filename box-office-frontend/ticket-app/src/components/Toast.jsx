import { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, Check, X } from 'lucide-react';

const ToastContext = createContext(null);
let nextId = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const notify = useCallback(
    (message, type = 'success') => {
      const id = ++nextId;
      setToasts((list) => [...list.slice(-2), { id, message, type }]);
      setTimeout(() => dismiss(id), 4500);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div aria-live="polite" className="fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-2 sm:left-auto">
        {toasts.map(({ id, message, type }) => (
          <div key={id} className="flex w-full items-start gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-sm shadow-lift sm:w-80">
            {type === 'error' ? (
              <AlertCircle size={18} strokeWidth={1.5} className="shrink-0 text-danger" />
            ) : (
              <Check size={18} strokeWidth={1.5} className="shrink-0 text-accent" />
            )}
            <p className="flex-1 whitespace-pre-line">{message}</p>
            <button type="button" onClick={() => dismiss(id)} aria-label="Dismiss notification">
              <X size={16} strokeWidth={1.5} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
