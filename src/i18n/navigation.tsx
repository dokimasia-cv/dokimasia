/**
 * @file src/i18n/navigation.tsx
 * @desc Locale-aware Link (the pathname hook is in use-pathname.ts). Hrefs are written without the locale. Built on
 *       next/link instead of next-intl's navigation, so pages ship no client i18n runtime.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import NextLink from "next/link";
import type { ComponentProps } from "react";
import { routing } from "./routing";

/** The one built locale. A second locale needs a real locale source here (a context or the URL). */
export const LOCALE = routing.defaultLocale;

export const PREFIX = `/${LOCALE}`;

/**
 * Put the locale in front of an absolute href. Relative, hash-only and external hrefs pass through.
 * @param href - a site path written without the locale
 * @returns the href the browser should follow
 */
export const localize = (href: string): string =>
  href.startsWith("/") && !href.startsWith("//") ? `${PREFIX}${href}` : href;

type LinkProps = Omit<ComponentProps<typeof NextLink>, "href"> & { href: string };

/**
 * next/link with the locale added to its href. Works in server and client components.
 * @param props - next/link props, with a locale-free string href
 */
export const Link = ({ href, ...rest }: LinkProps) => <NextLink href={localize(href)} {...rest} />;
