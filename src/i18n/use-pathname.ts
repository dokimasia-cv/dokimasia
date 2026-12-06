/**
 * @file src/i18n/use-pathname.ts
 * @desc Pathname hook without the locale prefix. Its own file, because next/navigation hooks may
 *       not be imported by the server components that use Link.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { usePathname as useNextPathname } from "next/navigation";
import { PREFIX } from "./navigation";

/**
 * The current pathname without the locale prefix, "/" on the home page.
 * @returns the locale-free path
 */
export const usePathname = (): string => {
  const p = useNextPathname() ?? "/";
  if (p === PREFIX) return "/";
  return p.startsWith(`${PREFIX}/`) ? p.slice(PREFIX.length) : p;
};
