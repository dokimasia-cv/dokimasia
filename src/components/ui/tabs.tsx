/**
 * @file src/components/ui/tabs.tsx
 * @desc Tab list with roving tabindex, and its tab panel.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { KeyboardEvent, ReactNode } from "react";
import { cx } from "@/lib/utils/cx";

/** One tab: its id and what the button shows. */
export type TabItem<T extends string> = { id: T; label: ReactNode };

/** Props of Tabs. */
type TabsProps<T extends string> = {
  /** Prefix for the tab and panel ids; pass the same one to TabPanel. */
  idBase: string;
  /** Accessible name of the tab list. */
  label: string;
  tabs: TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
  className?: string;
  size?: "sm" | "md";
};

/**
 * Index of the tab a key moves to, or -1 when the key is not a tab key.
 * @param key - KeyboardEvent.key
 * @param i - index of the selected tab
 * @param n - number of tabs
 */
const nextIndex = (key: string, i: number, n: number): number => {
  if (key === "ArrowRight") return (i + 1) % n;
  if (key === "ArrowLeft") return (i - 1 + n) % n;
  if (key === "Home") return 0;
  if (key === "End") return n - 1;
  return -1;
};

/**
 * Tabs with roving tabindex. Arrow keys, Home and End move and select.
 * Pair each tab with <TabPanel idBase={...} id={...}>.
 */
export const Tabs = <T extends string>({
  idBase,
  label,
  tabs,
  value,
  onChange,
  className,
  size = "md",
}: TabsProps<T>) => {
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const next = nextIndex(
      e.key,
      tabs.findIndex((t) => t.id === value),
      tabs.length,
    );
    if (next < 0) return;
    e.preventDefault();
    onChange(tabs[next].id);
    const el = e.currentTarget.querySelector<HTMLElement>(
      `#${CSS.escape(`${idBase}-tab-${tabs[next].id}`)}`,
    );
    el?.focus();
    el?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cx("flex overflow-x-auto", className)}
      onKeyDown={onKeyDown}
    >
      {tabs.map((t) => {
        const on = t.id === value;
        return (
          <button
            key={t.id}
            id={`${idBase}-tab-${t.id}`}
            type="button"
            role="tab"
            aria-selected={on}
            aria-controls={`${idBase}-panel-${t.id}`}
            tabIndex={on ? 0 : -1}
            className={cx(
              "shrink-0 cursor-pointer whitespace-nowrap transition-colors duration-100 focus-visible:-outline-offset-2",
              size === "md" ? "min-h-10 px-g2 sm:px-g4" : "min-h-10 px-g3 text-xs sm:min-h-8",
              on ? "bg-fg text-bg" : "text-muted hover:bg-surface hover:text-fg",
            )}
            onClick={() => onChange(t.id)}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
};

/** Props of TabPanel. */
type TabPanelProps = { idBase: string; id: string; className?: string; children: ReactNode };

/**
 * Panel for one tab, labelled by its tab button.
 */
export const TabPanel = ({ idBase, id, className, children }: TabPanelProps) => (
  <div
    role="tabpanel"
    id={`${idBase}-panel-${id}`}
    aria-labelledby={`${idBase}-tab-${id}`}
    tabIndex={-1}
    className={cx("animate-enter", className)}
  >
    {children}
  </div>
);
