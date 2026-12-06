/**
 * @file src/const/workspace.ts
 * @desc Resume workspace constants: its tabs and the files it accepts.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

/** Workspace tabs in display order. The open one is kept in the URL hash. */
export const WORKSPACE_TABS = [
  "grade",
  "edit",
  "review",
  "job",
  "letter",
  "portfolio",
  "compare",
] as const;

/** One workspace tab id. */
export type WorkspaceTab = (typeof WORKSPACE_TABS)[number];

/** File types the resume upload accepts. */
export const RESUME_ACCEPT = ".pdf,.json,application/pdf,application/json";

/** Pause after the last edit before the exported PDF's layout is re-graded, in ms. */
export const EXPORT_LAYOUT_DELAY_MS = 600;
