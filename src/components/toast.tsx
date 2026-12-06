"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";

type Toast = { id: number; text: string };
const ToastContext = createContext<(text: string) => void>(() => {});

// const toast = useToast(); toast("copied");
export function useToast() {
  return useContext(ToastContext);
}

// Short confirmations in the corner, announced politely to screen readers.
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const next = useRef(0);
  const show = useCallback((text: string) => {
    const id = next.current++;
    setToasts((t) => [...t.slice(-2), { id, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-g2"
      >
        {toasts.map((t) => (
          <p
            key={t.id}
            className="max-w-full animate-enter border border-fg bg-bg px-g3 py-g2 text-sm"
          >
            <span className="text-good">ok</span> <span className="text-muted">·</span> {t.text}
          </p>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
