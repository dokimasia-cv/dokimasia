/**
 * @file src/i18n/messages.ts
 * @desc Loads a locale's messages from `messages/<locale>/<namespace>.json`. A namespace or key a
 *       locale lacks falls back to English, so a half-done translation still renders. The en-XA
 *       pseudo-locale is generated from English.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { pseudoTree } from "./pseudo";
import { PSEUDO } from "./routing";

/** One file per area of the site, so each translator gets small files with clear owners. */
export const NAMESPACES = [
  "common",
  "home",
  "workspace",
  "grade",
  "editor",
  "rules",
  "articles",
  "sources",
  "contributors",
  "oa",
  "behavioral",
  "letter",
  "portfolio",
  "jobs",
  "compare",
  "review",
  "view",
  "certs",
  "ats",
  "seo",
] as const;

/** A namespace name. */
export type Namespace = (typeof NAMESPACES)[number];

/** Nested message tree. */
type Tree = { [key: string]: string | Tree };

/**
 * Lay `over` on top of `base`, key by key.
 * @param base - the fallback tree
 * @param over - the translated tree, possibly partial
 * @returns the merged tree
 */
const merge = (base: Tree, over: Tree): Tree => {
  const out: Tree = { ...base };
  for (const [k, v] of Object.entries(over)) {
    const b = out[k];
    out[k] = typeof v === "object" && typeof b === "object" ? merge(b, v) : v;
  }
  return out;
};

/**
 * Read one namespace file, or nothing when the locale has none.
 * @param locale - the locale folder
 * @param ns - the namespace
 * @returns the tree, or an empty one
 */
const read = async (locale: string, ns: Namespace): Promise<Tree> => {
  try {
    return (await import(`../../messages/${locale}/${ns}.json`)).default as Tree;
  } catch {
    return {};
  }
};

/**
 * Every namespace for a locale, English underneath.
 * @param locale - the locale to load
 * @returns messages keyed by namespace
 */
export const loadMessages = async (locale: string): Promise<Record<Namespace, Tree>> => {
  const out = {} as Record<Namespace, Tree>;
  for (const ns of NAMESPACES) {
    const en = await read("en", ns);
    out[ns] =
      locale === PSEUDO ? pseudoTree(en) : locale === "en" ? en : merge(en, await read(locale, ns));
  }
  return out;
};
