/**
 * @file src/i18n/use-pathname.ts
 * @desc Pathname hook without the locale prefix.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { usePathname as useNextPathname } from "next/navigation";
import { usePageLocale } from "./navigation";

/**
 * The current pathname without the locale prefix, "/" on the home page.
 * @returns the locale-free path
 */
export const usePathname = (): string => {
  const p = useNextPathname() ?? "/";
  const prefix = `/${usePageLocale()}`;
  if (p === prefix) return "/";
  return p.startsWith(`${prefix}/`) ? p.slice(prefix.length) : p;
};
