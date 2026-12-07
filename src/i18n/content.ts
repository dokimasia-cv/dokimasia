/**
 * @file src/i18n/content.ts
 * @desc Long-form pages (privacy, terms, the API docs) live as whole MDX files per locale in
 *       `content/<locale>/`. A locale without its own copy gets the English one.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import type { ComponentType } from "react";

/** The long-form pages. */
export type ContentName = "privacy" | "terms" | "api";

/**
 * Load a long-form page for a locale.
 * @param locale - the page's locale
 * @param name - which page
 * @returns the MDX component
 */
export const loadContent = async (locale: string, name: ContentName): Promise<ComponentType> => {
  try {
    return (await import(`../../content/${locale}/${name}.mdx`)).default;
  } catch {
    return (await import(`../../content/en/${name}.mdx`)).default;
  }
};
