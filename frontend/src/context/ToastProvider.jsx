import { useCallback, useMemo, useRef, useState } from "react";
import { ToastContext } from "./toastContext";
import Icon from "../components/Icon";
import { cx } from "../utils/cx";

const TONE = {
  success: "border-emerald-300 bg-emerald-50 text-emerald-800",
  error: "border-red-300 bg-red-50 text-red-800",
  info: "border-brand-200 bg-brand-50 text-brand-800",
};

// Small messages that appear in the corner and disappear by themselves after 4 seconds
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((item) => item.id !== id)), []);

  const toast = useCallback(
    (text, type = "success") => {
      const id = nextId.current++;
      setToasts((list) => [...list.slice(-3), { id, text, type }]);
      setTimeout(() => dismiss(id), 4000);
    },
    [dismiss]
  );

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-[80] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2">
        {toasts.map((item) => (
          <div key={item.id} className={cx("pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg", TONE[item.type] || TONE.info)}>
            <span className="min-w-0 flex-1">{item.text}</span>
            <button type="button" aria-label="Dismiss message" onClick={() => dismiss(item.id)} className="shrink-0 rounded p-0.5 hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-brand-600">
              <Icon name="x" size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}