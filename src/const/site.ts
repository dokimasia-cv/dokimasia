/**
 * @file src/const/site.ts
 * @desc Site identity: name, public address and source links.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

/**
 * The public address. Canonicals, the sitemap and JSON-LD all use it, so a fork
 * that serves elsewhere sets NEXT_PUBLIC_SITE_URL.
 */
export const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://dokimasia.cc").replace(/\/$/, "");

/** Product name as written in titles and structured data. */
export const NAME = "Dokimasia";

/** GitHub organisation. */
export const ORG_URL = "https://github.com/dokimasia-cv";

/** Source repository. */
export const REPO = `${ORG_URL}/dokimasia`;

/** Licence file in the repository. */
export const LICENSE_URL = `${REPO}/blob/main/LICENSE`;

/** GitHub Pages project path ("" on the custom domain). Set at build time by next.config.ts. */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
