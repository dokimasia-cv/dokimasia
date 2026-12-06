/**
 * @file src/components/features/workspace/use-tab.ts
 * @desc The open workspace tab, kept in the URL hash so reload and back/forward keep it.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { useSyncExternalStore } from "react";
import { WORKSPACE_TABS, type WorkspaceTab } from "@/const/workspace";

/** Last tab read from the hash; other hashes (the skip link) leave it alone. */
let lastTab: WorkspaceTab = "grade";

/**
 * Read the tab from the hash, keeping the last one when the hash is not a tab.
 * @returns the open tab
 */
const readTab = (): WorkspaceTab => {
  const hash = window.location.hash.slice(1) as WorkspaceTab;
  if (WORKSPACE_TABS.includes(hash)) lastTab = hash;
  return lastTab;
};

/**
 * Subscribe to hash changes.
 * @param notify - called on every hashchange
 * @returns unsubscribe
 */
const subscribeHash = (notify: () => void) => {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
};

/** Server snapshot: the grade tab. */
const serverTab = (): WorkspaceTab => "grade";

/**
 * Open a tab by writing the hash.
 * @param tab - tab to open
 */
export const setTab = (tab: WorkspaceTab): void => {
  lastTab = tab;
  if (window.location.hash.slice(1) !== tab) window.location.hash = tab;
};

/**
 * The open workspace tab, re-rendering on hash changes.
 * @returns the open tab
 */
export const useTab = (): WorkspaceTab => useSyncExternalStore(subscribeHash, readTab, serverTab);
