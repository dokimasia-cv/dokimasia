/**
 * @file src/i18n/pseudo.ts
 * @desc The en-XA pseudo-locale, built from English in dev: letters get accents, text grows by
 *       about a third, and each message is wrapped in brackets. Plain English left on a page is
 *       a string that skipped the message files; clipped or overflowing text is a layout that
 *       will break in a longer language.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { type Part, parse } from "./icu";

/** Accented stand-ins for ASCII letters. */
const ACCENT: Record<string, string> = Object.fromEntries(
  [..."abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"].map((c, i) => [
    c,
    [..."áƀçđéƒĝĥíĵķĺɱñóþǫŕšŧúṽŵẋýžÁƁÇĐÉƑĜĤÍĴĶĹḾÑÓÞǪŔŠŦÚṼŴẊÝŽ"][i],
  ]),
);

/**
 * Accent a run of text and pad each word by about 35%.
 * @param s - plain text
 * @returns the pseudo text
 */
const stretch = (s: string): string =>
  // Each word grows by its own third, as real translations do, so no one run is unbreakable.
  s.replace(
    /[A-Za-z]+/g,
    (w) => [...w].map((c) => ACCENT[c] ?? c).join("") + "~".repeat(Math.ceil(w.length * 0.35)),
  );

/**
 * Write parts back to message text with every text run stretched. Quote characters ICU would
 * read as syntax.
 * @param parts - the parsed message
 * @returns the pseudo message
 */
const write = (parts: Part[]): string =>
  parts
    .map((p) => {
      if (p.type === "text") return stretch(p.value).replace(/'/g, "''").replace(/[{}<]/g, "'$&'");
      if (p.type === "pound") return "#";
      if (p.type === "arg") return `{${p.name}}`;
      if (p.type === "tag") return `<${p.name}>${write(p.children)}</${p.name}>`;
      const cases = Object.entries(p.cases)
        .map(([k, v]) => `${k} {${write(v)}}`)
        .join(" ");
      return `{${p.name}, ${p.type}, ${cases}}`;
    })
    .join("");

/**
 * Turn one English message into its pseudo form.
 * @param src - the English message
 * @returns the bracketed, accented, longer message
 */
export const pseudo = (src: string): string => `[${write(parse(src))}]`;

/**
 * Turn a whole message tree into pseudo text, leaving keys as they are.
 * @param tree - nested messages
 * @returns the same shape with every message converted
 */
export const pseudoTree = <T>(tree: T): T =>
  (typeof tree === "string"
    ? pseudo(tree)
    : Object.fromEntries(
        Object.entries(tree as Record<string, unknown>).map(([k, v]) => [k, pseudoTree(v)]),
      )) as T;

/**
 * Turn a tree of plain text (not ICU messages, such as brief text) into pseudo text.
 * @param tree - nested text
 * @returns the same shape, every string stretched and bracketed
 */
export const pseudoText = <T>(tree: T): T =>
  (typeof tree === "string"
    ? `[${stretch(tree)}]`
    : Array.isArray(tree)
      ? tree.map(pseudoText)
      : tree && typeof tree === "object"
        ? Object.fromEntries(Object.entries(tree).map(([k, v]) => [k, pseudoText(v)]))
        : tree) as T;
