/**
 * @file src/components/layout/theme-toggle.tsx
 * @desc The theme button that cycles auto, light and dark.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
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

/**
 * Subscribe to theme changes announced by theme.js.
 * @param notify - called when the theme changes
 * @returns a function that removes the listener
 */
const subscribe = (notify: () => void) => {
  window.addEventListener("dokimasia:theme", notify);
  return () => window.removeEventListener("dokimasia:theme", notify);
};

/**
 * Renders one button that cycles auto, light, dark. The choice is saved by theme.js.
 * @param props - an optional class name
 */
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
