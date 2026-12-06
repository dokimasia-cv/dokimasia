import type { Metadata, Viewport } from "next";
import { Geist_Mono } from "next/font/google";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { JsonLd } from "@/components/layout/json-ld";
import { ToastProvider } from "@/components/ui";
import { NAME, ORG_URL, REPO, SITE } from "@/const/site";
import { ORG_ID, pageMeta, ROUTES } from "@/lib/seo/meta";
import "./globals.css";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

// Site-wide defaults only. Each page sets its own title, description, canonical and share text through pageMeta.
// No canonical here: a child page without its own (a 404, a custom brief) would inherit the home URL.
const HOME = pageMeta(ROUTES.home);
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: HOME.title,
  description: HOME.description,
  openGraph: HOME.openGraph,
  twitter: HOME.twitter,
  applicationName: NAME,
  // Security: links and requests that leave the site carry no referrer. The CSP meta is added by scripts/build/postbuild.ts.
  referrer: "no-referrer",
};

const SITE_LD = {
  "@graph": [
    {
      "@type": "Organization",
      "@id": ORG_ID,
      name: NAME,
      url: `${SITE}/`,
      logo: `${SITE}/icon.svg`,
      sameAs: [REPO, ORG_URL],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE}/#site`,
      name: NAME,
      url: `${SITE}/`,
      publisher: { "@id": ORG_ID },
      inLanguage: "en",
    },
  ],
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafaf9" },
    { media: "(prefers-color-scheme: dark)", color: "#0f0e0d" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // theme.js sets data-theme on <html> before hydration, hence the suppression.
    <html lang="en" className={`${geistMono.variable} h-full antialiased`} suppressHydrationWarning>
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
          skip to content
        </a>
        <ToastProvider>
          <Header />
          <div id="content" tabIndex={-1} className="flex-1 outline-none">
            {children}
          </div>
          <Footer />
        </ToastProvider>
      </body>
    </html>
  );
}
