"use client";

import { useSyncExternalStore } from "react";

type Pref = "system" | "light" | "dark";
const NEXT: Record<Pref, Pref> = { system: "light", light: "dark", dark: "system" };
const LABEL: Record<Pref, string> = { system: "auto", light: "light", dark: "dark" };

declare global {
  interface Window {
    // Defined by public/theme.js, which runs before the page paints.
    dokimasiaTheme?: { get: () => Pref; set: (pref: Pref) => void };
  }
}

const subscribe = (notify: () => void) => {
  window.addEventListener("dokimasia:theme", notify);
  return () => window.removeEventListener("dokimasia:theme", notify);
};

// One button that cycles auto, light, dark. The choice is saved by theme.js.
export const ThemeToggle = ({ className = "" }: { className?: string }) => {
  const pref = useSyncExternalStore<Pref>(
    subscribe,
    () => window.dokimasiaTheme?.get() ?? "system",
    () => "system",
  );
  return (
    <button
      type="button"
      className={className}
      aria-label={`Theme: ${LABEL[pref]}. Switch to ${LABEL[NEXT[pref]]}.`}
      title={`Theme: ${LABEL[pref]}`}
      onClick={() => window.dokimasiaTheme?.set(NEXT[pref])}
    >
      <span aria-hidden="true">theme:</span>
      <span aria-hidden="true" className="inline-block min-w-[5ch] text-left text-fg">
        {LABEL[pref]}
      </span>
    </button>
  );
};
