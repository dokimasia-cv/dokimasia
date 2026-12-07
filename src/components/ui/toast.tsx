/**
 * @file src/components/ui/toast.tsx
 * @desc Toast provider and hook: short confirmations in the corner.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { createContext, type ReactNode, useCallback, useContext, useRef, useState } from "react";
import { useT } from "@/i18n/client";

/** One visible toast. */
type Toast = { id: number; text: string };

/** How long a toast stays, in ms. */
const TOAST_MS = 3200;

/** Shows a toast; a no-op outside the provider. */
const ToastContext = createContext<(text: string) => void>(() => {});

/**
 * The function that shows a toast.
 * @example const toast = useToast(); toast("copied");
 */
export const useToast = () => useContext(ToastContext);

/**
 * Holds the toast stack (at most three) and announces each politely to screen readers.
 */
export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const ok = useT("common")("toast.ok");
  const next = useRef(0);
  const show = useCallback((text: string) => {
    const id = next.current++;
    setToasts((t) => [...t.slice(-2), { id, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), TOAST_MS);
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
            <span className="text-good">{ok}</span> <span className="text-muted">·</span> {t.text}
          </p>
        ))}
      </div>
    </ToastContext.Provider>
  );
};
