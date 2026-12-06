/**
 * @file src/const/nav.ts
 * @desc Header and footer navigation links.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

/** One internal navigation link. */
export type NavLink = { href: string; label: string };

/** The three tools, in the header. */
export const PRIMARY_NAV: NavLink[] = [
  { href: "/", label: "resume" },
  { href: "/oa/", label: "oa practice" },
  { href: "/behavioral/", label: "behavioral" },
];

/** Reference and legal pages, in the footer. */
export const FOOTER_NAV: NavLink[] = [
  { href: "/ats/", label: "ats" },
  { href: "/certs/", label: "certs" },
  { href: "/sources/", label: "sources" },
  { href: "/privacy/", label: "privacy" },
  { href: "/terms/", label: "terms" },
];
