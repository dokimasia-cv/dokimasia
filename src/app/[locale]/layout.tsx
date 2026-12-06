/**
 * @file src/app/[locale]/layout.tsx
 * @desc Layout for every page of one locale: fixes the locale for static rendering, then renders the document.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { setRequestLocale } from "next-intl/server";
import { Document } from "@/components/layout/document";
import { routing } from "@/i18n/routing";

/** One build per locale; there is no server to pick one at request time. */
export const generateStaticParams = () => routing.locales.map((locale) => ({ locale }));

/** Any other locale segment is a 404, not a render. */
export const dynamicParams = false;

/**
 * Sets the locale before anything reads it, so the page renders at build time.
 */
const LocaleLayout = async ({ children, params }: LayoutProps<"/[locale]">) => {
  const { locale } = await params;
  setRequestLocale(locale);
  return <Document locale={locale}>{children}</Document>;
};

export default LocaleLayout;
