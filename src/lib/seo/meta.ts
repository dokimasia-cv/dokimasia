/**
 * @file src/lib/seo/meta.ts
 * @desc Page metadata for the site: the table of fixed routes with their titles and
 *       descriptions, canonical URLs, social cards and JSON-LD.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { NAME, SITE } from "@/const/site";
import { routing } from "@/i18n/routing";

/** A fixed page. Its title and description are under "routes" in messages/<locale>/seo.json. */
export type Route = { path: string; source: string };

// Every fixed page. `path` has no leading slash and ends in "/" (trailingSlash is on); "" is home.
// `source` is the file whose last commit dates the page in the sitemap.
export const ROUTES = {
  home: {
    path: "",
    source: "src/app/[locale]/(tools)/page.tsx",
  },
  rules: {
    path: "rules/",
    source: "src/lib/grade/weights.ts",
  },
  certs: {
    path: "certs/",
    source: "src/lib/certs/data.json",
  },
  contributors: {
    path: "contributors/",
    source: "src/lib/contributors.ts",
  },
  sources: {
    path: "sources/",
    source: "src/data/studies.json",
  },
  ats: {
    path: "ats/",
    source: "src/app/[locale]/(articles)/ats/page.tsx",
  },
  oa: {
    path: "oa/",
    source: "src/app/[locale]/(tools)/oa/page.tsx",
  },
  behavioral: {
    path: "behavioral/",
    source: "src/lib/behavioral/questions.ts",
  },
  api: {
    path: "api/",
    source: "src/app/[locale]/(articles)/api/page.mdx",
  },
  privacy: {
    path: "privacy/",
    source: "src/app/[locale]/(articles)/privacy/page.mdx",
  },
  terms: {
    path: "terms/",
    source: "src/app/[locale]/(articles)/terms/page.mdx",
  },
} satisfies Record<string, Route>;

/**
 * Build a page's canonical URL. Pages live under the locale, and with one locale every canonical is the default one.
 * @param path - the route path, without a leading slash and ending in a slash
 * @returns the absolute URL
 */
export const url = (path: string) => `${SITE}/${routing.defaultLocale}/${path}`;

// The share image made by src/app/opengraph-image.tsx (postbuild gives it the .png name).
// Named here because a page's own openGraph replaces the layout's whole, image included.
const IMAGE = { url: "/opengraph-image.png", width: 1200, height: 630 };

/**
 * Build the Next.js metadata for a page, with canonical URL, Open Graph and Twitter card. The share image is repeated here because a page's own openGraph replaces the layout's whole.
 * @param r - the page's path, title, description and share image alt text
 * @returns the metadata object
 */
export const pageMeta = (r: {
  path: string;
  title: string;
  description: string;
  alt: string;
}): Metadata => {
  const canonical = url(r.path);
  const image = { ...IMAGE, alt: r.alt };
  return {
    title: r.title,
    description: r.description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      siteName: NAME,
      url: canonical,
      title: r.title,
      description: r.description,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: r.title,
      description: r.description,
      images: [image],
    },
  };
};

/**
 * Serialise structured data for a script tag. Following Next's JSON-LD guide, it escapes the less-than sign so a string can never close the script tag.
 * @param data - the schema.org fields, without @context
 * @returns the JSON text
 */
export const jsonLd = (data: object) =>
  JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c");

export const ORG_ID = `${SITE}/#org`;

/** A fixed page's name in ROUTES. */
export type RouteId = keyof typeof ROUTES;

/**
 * A fixed page's title, description and share image text in a locale.
 * @param id - the route
 * @param locale - the page's locale
 * @returns the translated text
 */
export const routeText = async (id: RouteId, locale: string) => {
  const t = await getTranslations({ locale, namespace: "seo" });
  return {
    title: t(`routes.${id}.title`),
    description: t(`routes.${id}.description`),
    alt: t("imageAlt"),
  };
};

/**
 * Build the metadata for a fixed page in a locale.
 * @param id - the route
 * @param locale - the page's locale
 * @returns the metadata object
 */
export const routeMeta = async (id: RouteId, locale: string): Promise<Metadata> =>
  pageMeta({ path: ROUTES[id].path, ...(await routeText(id, locale)) });
