/**
 * @file src/i18n/provider.tsx
 * @desc Server side of client translations: picks the namespaces a page's client components need
 *       and hands them to I18nProvider, so each page ships only its own messages.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { getLocale, getMessages } from "next-intl/server";
import type { ReactNode } from "react";
import { I18nProvider } from "./client";
import type { Namespace } from "./messages";

/**
 * Wrap client components that call useT for these namespaces.
 * @param props.ns - the namespaces to send to the browser
 * @param props.locale - the locale, when the request locale is not set (the root 404)
 */
export const Messages = async ({
  ns,
  locale: given,
  children,
}: {
  ns: Namespace[];
  locale?: string;
  children: ReactNode;
}) => {
  const locale = given ?? (await getLocale());
  const all = await getMessages({ locale });
  const picked = Object.fromEntries(ns.map((n) => [n, all[n]]));
  return (
    <I18nProvider locale={locale} messages={picked}>
      {children}
    </I18nProvider>
  );
};
