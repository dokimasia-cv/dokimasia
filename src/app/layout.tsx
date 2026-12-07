/**
 * @file src/app/layout.tsx
 * @desc Root layout: site-wide metadata and styles. src/components/layout/document.tsx renders <html>, so it can set lang per locale.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import type { Metadata, Viewport } from "next";
import { NAME, SITE } from "@/const/site";
import { pageMeta, ROUTES } from "@/lib/seo/meta";
import SEO from "../../messages/en/seo.json";
import "./globals.css";

// Site-wide defaults only. Each page sets its own title, description, canonical and share text through pageMeta.
// No canonical here: a child page without its own (a 404, a custom brief) would inherit the home URL.
// English, as the root pages outside a locale are.
const HOME = pageMeta({ path: ROUTES.home.path, ...SEO.routes.home, alt: SEO.imageAlt });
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

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafaf9" },
    { media: "(prefers-color-scheme: dark)", color: "#0f0e0d" },
  ],
};

/**
 * Renders its children as they are: the locale layout and the root pages bring their own document.
 */
const RootLayout = ({ children }: LayoutProps<"/">) => children;

export default RootLayout;
