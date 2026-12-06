/**
 * @file src/lib/utils/html.ts
 * @desc Decodes the HTML entities that turn up in job pages and LinkedIn exports.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  "#39": "'",
  rsquo: "'",
  lsquo: "'",
  nbsp: " ",
  mdash: "-",
  ndash: "-",
};

/**
 * Decode the common HTML entities in one pass, so "&amp;lt;" becomes "&lt;" and not "<". Unknown
 * entities stay as written, and non-breaking spaces become plain spaces.
 * @param s - text with entities
 * @returns the decoded text
 */
export const decodeEntities = (s: string): string =>
  s.replace(/&(#39|[a-z]+);/g, (e, name: string) => ENTITIES[name] ?? e).replace(/ /g, " ");
