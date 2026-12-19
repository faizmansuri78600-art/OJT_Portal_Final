import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { CheckCircle2, Info, TriangleAlert, XCircle } from "lucide-react";

// const toast = useToast();  toast.success("Saved");  toast.error(getErrorMessage(err));
const ToastContext = createContext(null);
const TONE = {
  success: { icon: CheckCircle2, stripe: "border-l-success-dot" },
  error: { icon: XCircle, stripe: "border-l-danger-dot" },
  warning: { icon: TriangleAlert, stripe: "border-l-warning-dot" },
  info: { icon: Info, stripe: "border-l-info-dot" },
};

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((tone, message) => {
    const id = Date.now() + Math.random();
    setItems((list) => [...list, { id, tone, message }]);
    setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), 4500);
  }, []);
  const api = useMemo(() => ({
    success: (m) => push("success", m), error: (m) => push("error", m), warning: (m) => push("warning", m), info: (m) => push("info", m),
  }), [push]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="fixed bottom-5 right-5 z-toast flex w-[min(92vw,380px)] flex-col gap-3" aria-live="polite">
        {items.map((t) => {
          const { icon: Icon, stripe } = TONE[t.tone];
          return (
            <div key={t.id} role="status" className={`flex items-start gap-3 rounded-md border border-l-4 border-line bg-surface p-3.5 text-sm text-heading shadow-card-hover ${stripe}`}>
              <Icon size={18} className="mt-0.5 flex-none" aria-hidden="true" />
              <span>{t.message}</span>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
