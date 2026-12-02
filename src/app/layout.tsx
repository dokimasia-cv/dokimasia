import type { Metadata, Viewport } from "next";
import { Geist_Mono } from "next/font/google";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { ToastProvider } from "@/components/toast";
import "./globals.css";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://offerready.github.io";
const TITLE = "OfferReady: grade, edit and export your resume in the browser";
const DESCRIPTION =
  "Free, open-source resume grader and editor. Scores a PDF or JSON Resume against a public rule list, with job match, a portfolio check and OA practice. Your resume stays in your browser.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: "OfferReady",
  // Security: links and requests that leave the site carry no referrer. The CSP meta is added by scripts/postbuild.ts.
  referrer: "no-referrer",
  openGraph: {
    type: "website",
    siteName: "OfferReady",
    title: TITLE,
    description: DESCRIPTION,
    url: `${BASE_PATH}/`,
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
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
      </head>
      <body className="flex min-h-full flex-col font-mono text-sm">
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-2 focus:z-50 focus:border focus:border-fg focus:bg-bg focus:px-3 focus:py-2"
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
