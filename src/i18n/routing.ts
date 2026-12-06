/**
 * @file src/i18n/routing.ts
 * @desc Locales the site is built for. Every page lives under /<locale>/.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { defineRouting } from "next-intl/routing";

/** English only for now; adding a locale means a messages file and an entry here. */
export const routing = defineRouting({
  locales: ["en"],
  defaultLocale: "en",
  localePrefix: "always",
});

/** One of the built locales. */
export type Locale = (typeof routing.locales)[number];
