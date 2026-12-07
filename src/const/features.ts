/**
 * @file src/const/features.ts
 * @desc What the home page lists the app doing, before a resume is open.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

/** One feature row: its message id under "features" in workspace.json, and a link when it has its
 *  own page. */
export type Feature = { id: string; href?: string };

/** Feature rows in display order. */
export const FEATURES: Feature[] = [
  { id: "grade" },
  { id: "edit" },
  { id: "export" },
  { id: "compare" },
  { id: "job" },
  { id: "letter" },
  { id: "portfolio" },
  { id: "oa", href: "/oa/" },
  { id: "behavioral", href: "/behavioral/" },
];
