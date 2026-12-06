/**
 * @file src/i18n/navigation.ts
 * @desc Locale-aware Link and pathname hook. Hrefs are written without the locale.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

export const { Link, usePathname } = createNavigation(routing);
