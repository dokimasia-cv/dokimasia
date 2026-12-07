/**
 * @file src/const/nav.ts
 * @desc Header and footer navigation links.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Messages } from "@/i18n/types";

/** One internal navigation link. `key` names its label under "nav" in messages/<locale>/common.json. */
export type NavLink = { href: string; key: Exclude<keyof Messages["common"]["nav"], "label"> };

/** The three tools, in the header. */
export const PRIMARY_NAV: NavLink[] = [
  { href: "/", key: "home" },
  { href: "/oa/", key: "oa" },
  { href: "/behavioral/", key: "behavioral" },
];

/** Footer columns. `key` names the heading under "layout.columns" in messages/<locale>/common.json. */
export const FOOTER_COLUMNS: { key: "tools" | "reference" | "project"; links: NavLink[] }[] = [
  { key: "tools", links: PRIMARY_NAV },
  {
    key: "reference",
    links: [
      { href: "/ats/", key: "ats" },
      { href: "/certs/", key: "certs" },
      { href: "/sources/", key: "sources" },
      { href: "/api/", key: "api" },
    ],
  },
  {
    key: "project",
    links: [
      { href: "/contributors/", key: "contributors" },
      { href: "/privacy/", key: "privacy" },
      { href: "/terms/", key: "terms" },
    ],
  },
];
