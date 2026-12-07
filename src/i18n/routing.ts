/**
 * @file src/i18n/routing.ts
 * @desc Locales the site is built for. Every page lives under /<locale>/.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { defineRouting } from "next-intl/routing";

/** The pseudo-locale: generated from English, served by `bun dev` only. */
export const PSEUDO = "en-XA";

/** Locales built for production. Adding one means a `messages/<locale>/` folder and an entry here. */
export const LOCALES = ["en"] as const;

/**
 * Each locale's name in its own language, for the language menu. Add one with its locale.
 * Not translated: a reader looks for their own language by the name they know it by.
 */
export const LOCALE_NAMES: Record<string, string> = {
  en: "English",
  [PSEUDO]: "Ƥšéúđó",
};

export const routing = defineRouting({
  locales: process.env.NODE_ENV === "production" ? [...LOCALES] : [...LOCALES, PSEUDO],
  defaultLocale: "en",
  localePrefix: "always",
});

/** One of the built locales. */
export type Locale = (typeof routing.locales)[number];
