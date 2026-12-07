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

export const routing = defineRouting({
  locales: process.env.NODE_ENV === "production" ? [...LOCALES] : [...LOCALES, PSEUDO],
  defaultLocale: "en",
  localePrefix: "always",
});

/** One of the built locales. */
export type Locale = (typeof routing.locales)[number];
