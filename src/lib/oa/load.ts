/**
 * @file src/lib/oa/load.ts
 * @desc Reads brief text for a locale, on the server: `messages/<locale>/briefs/<id>.json` laid
 *       over English, so a half-translated brief still has every field. The en-XA pseudo-locale
 *       is built from English.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { pseudoText } from "@/i18n/pseudo";
import { PSEUDO } from "@/i18n/routing";
import { overlay, type PoolText, type TextTree } from "./text";

/**
 * Read one brief text file, or nothing when the locale has none.
 * @param locale - the locale folder
 * @param name - the brief id, or _pool
 * @returns the tree, or an empty one
 */
const read = async (locale: string, name: string): Promise<TextTree> => {
  try {
    return (await import(`../../../messages/${locale}/briefs/${name}.json`)).default as TextTree;
  } catch {
    return {};
  }
};

/**
 * A brief's text, or the pool's when the name is _pool, in one locale over English.
 * @param locale - the page locale
 * @param name - the brief id, or _pool
 * @returns the text tree
 */
export const briefText = async (locale: string, name: string): Promise<TextTree> => {
  const en = await read("en", name);
  if (locale === "en") return en;
  if (locale === PSEUDO) return pseudoText(en);
  return overlay(en, await read(locale, name));
};

/**
 * The shared pool's text in one locale.
 * @param locale - the page locale
 * @returns the pool text
 */
export const poolText = async (locale: string): Promise<PoolText> =>
  (await briefText(locale, "_pool")) as PoolText;
