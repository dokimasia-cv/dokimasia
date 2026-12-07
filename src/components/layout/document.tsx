/**
 * @file src/components/layout/document.tsx
 * @desc The <html> frame of every page: theme script, fonts, skip link, header and footer.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { Geist_Mono } from "next/font/google";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { ToastProvider } from "@/components/ui";
import { type NavLink, PRIMARY_NAV } from "@/const/nav";
import { AUTHOR, BASE_PATH, NAME, ORG_URL, REPO, SITE } from "@/const/site";
import { Messages } from "@/i18n/provider";
import { routing } from "@/i18n/routing";
import { ORG_ID, ROUTES, url } from "@/lib/seo/meta";
import { Footer } from "./footer";
import { Header } from "./header";
import { JsonLd } from "./json-ld";

/** The one typeface, self-hosted by Next. */
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Who publishes the site, and the site itself, for search engines. */
const SITE_LD = {
  "@graph": [
    {
      "@type": "Organization",
      "@id": ORG_ID,
      name: NAME,
      url: `${SITE}/`,
      logo: `${SITE}/icon.svg`,
      sameAs: [REPO, ORG_URL],
      founder: { "@id": AUTHOR.id },
    },
    {
      "@type": "Person",
      "@id": AUTHOR.id,
      name: AUTHOR.name,
      url: AUTHOR.url,
      sameAs: [...AUTHOR.sameAs],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE}/#site`,
      name: NAME,
      url: url(ROUTES.home.path),
      publisher: { "@id": ORG_ID },
      creator: { "@id": AUTHOR.id },
      inLanguage: routing.defaultLocale,
    },
  ],
};

/**
 * Renders the page document for a locale. The locale layout and the root 404 both use it,
 * because the root layout cannot know the locale and so renders no <html> of its own.
 * @param locale - the page's locale, for lang and messages
 * @param children - the page
 */
export const Document = async ({ locale, children }: { locale: string; children: ReactNode }) => {
  const t = await getTranslations({ locale, namespace: "common.layout" });
  const tn = await getTranslations({ locale, namespace: "common.nav" });
  const nav = Object.fromEntries(
    ["label", ...PRIMARY_NAV.map((n) => n.key)].map((k) => [k, tn(k as "label" | NavLink["key"])]),
  );
  return (
    // theme.js sets data-theme on <html> before hydration, hence the suppression.
    <html
      lang={locale}
      className={`${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      {/* biome-ignore lint/style/noHeadElement: the rule targets the pages router; an app router document renders its own head. */}
      <head>
        {/* Blocking on purpose: it picks light or dark before the first paint.
            An external file, so a CSP needs no inline-script allowance for it. */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src={`${BASE_PATH}/theme.js`} />
        <JsonLd data={SITE_LD} />
      </head>
      <body className="flex min-h-full flex-col font-mono text-sm">
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-4 focus:z-50 focus:border focus:border-fg focus:bg-bg focus:px-g3 focus:py-g2"
        >
          {t("skip")}
        </a>
        <Messages locale={locale} ns={["common"]}>
          <ToastProvider>
            <Header nav={nav} />
            <div id="content" tabIndex={-1} className="flex-1 outline-none">
              {children}
            </div>
            <Footer locale={locale} />
          </ToastProvider>
        </Messages>
      </body>
    </html>
  );
};
