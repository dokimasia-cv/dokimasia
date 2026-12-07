/**
 * @file src/i18n/navigation.tsx
 * @desc Locale-aware Link (the pathname hook is in use-pathname.ts). Hrefs are written without the
 *       locale; the locale comes from the URL. Built on next/link instead of next-intl's
 *       navigation, so pages ship no client i18n runtime.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import NextLink from "next/link";
import { useParams } from "next/navigation";
import type { ComponentProps } from "react";
import { routing } from "./routing";

/**
 * The locale of the current page, from its URL. The root 404 has none and gets the default.
 * @returns the locale code
 */
export const usePageLocale = (): string => {
  const p = useParams<{ locale?: string }>();
  return typeof p?.locale === "string" ? p.locale : routing.defaultLocale;
};

/**
 * Put the locale in front of an absolute href. Relative, hash-only and external hrefs pass through.
 * @param href - a site path written without the locale
 * @param locale - the locale to add
 * @returns the href the browser should follow
 */
export const localize = (href: string, locale: string): string =>
  href.startsWith("/") && !href.startsWith("//") ? `/${locale}${href}` : href;

type LinkProps = Omit<ComponentProps<typeof NextLink>, "href"> & { href: string };

/**
 * next/link with the page's locale added to its href.
 * @param props - next/link props, with a locale-free string href
 */
export const Link = ({ href, ...rest }: LinkProps) => (
  <NextLink href={localize(href, usePageLocale())} {...rest} />
);
