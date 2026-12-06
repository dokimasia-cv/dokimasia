/**
 * @file src/lib/render/from-pdf.ts
 * @desc Builds a custom template that comes close to an uploaded PDF: page size, margins,
 *       body size, font family, header alignment and spacing. Colours, borders, columns and
 *       images do not carry over.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { type FontId, PRESETS, parseTemplate, type Template } from "@dokimasia/render";
import { clamp } from "@/lib/utils/number";
import type { PdfDoc, PdfItem } from "../pdf/types";
import type { DocType } from "../resume/types";

// A custom template that comes close to an uploaded PDF: page size, margins, body
// size, font family, header alignment and spacing. Colours, borders, columns and
// images don't carry over, and only the three standard font families exist, so
// the result is a starting point, not a copy.

const SERIF =
  /times|serif|garamond|georgia|cambria|minion|palatino|baskerville|charter|book ?antiqua|libertin|caslon|^cm(r|bx|ti|csc|sl)\d|computer ?modern|lmroman/i;
const MONO = /courier|mono|consol|menlo|inconsolata|fira ?code|cmtt|lmmono/i;

/**
 * Map a PDF font name to one of the three standard families: courier, times or helvetica.
 * @param name - the font name, possibly with a subset prefix
 * @returns the font id
 */
export const fontFamily = (name = ""): FontId => {
  const n = name.replace(/^[A-Z]{6}\+/, "");
  return MONO.test(n) ? "courier" : SERIF.test(n) ? "times" : "helvetica";
};

/**
 * Round a number to the nearest half.
 * @param v - the number
 * @returns the rounded number
 */
const half = (v: number) => Math.round(v * 2) / 2;

/**
 * Find the value that covers the most characters, so one big heading does not win.
 * @param items - text items
 * @param key - reads the value to count from an item
 * @returns the most common value, or undefined for no items
 */
const mode = <T>(items: PdfItem[], key: (i: PdfItem) => T): T | undefined => {
  const count = new Map<T, number>();
  for (const i of items) count.set(key(i), (count.get(key(i)) ?? 0) + i.str.length);
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0];
};

/**
 * Read a quantile from a list of numbers.
 * @param xs - the numbers
 * @param q - the quantile from 0 to 1
 * @returns the value at that quantile, or 0 for an empty list
 */
const quantile = (xs: number[], q: number): number => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))] ?? 0;
};

/**
 * Guess a template from an uploaded PDF. It is a starting point, not a copy, because only three standard font families exist.
 * @param doc - the extracted PDF
 * @param docType - whether the document is a resume or a CV
 * @returns a custom template
 */
export const templateFromPdf = (doc: PdfDoc, docType: DocType): Template => {
  const base = docType === "cv" ? PRESETS.cv : PRESETS.classic;
  const items = doc.items.filter((i) => i.str.trim());
  if (!items.length) return { ...base, id: "custom", name: "From my upload" };

  const body = mode(items, (i) => half(i.size)) ?? base.font.size;
  const bodyItems = items.filter((i) => Math.abs(i.size - body) < 0.6);
  const biggest = items.reduce((a, b) => (b.size > a.size ? b : a));
  const first = items.filter((i) => i.page === 1);

  // Lines are items sharing a y on a page; their spacing over the font size gives the density.
  const ys = [...new Set(bodyItems.filter((i) => i.page === 1).map((i) => Math.round(i.y)))].sort(
    (a, b) => a - b,
  );
  const gaps = ys
    .slice(1)
    .map((y, k) => y - ys[k])
    .filter((g) => g > 0 && g < body * 3);
  const leading = gaps.length ? quantile(gaps, 0.5) / body : 1.3;

  const nameCenter = biggest.x + biggest.w / 2;
  const centred = Math.abs(nameCenter - doc.pageWidth / 2) < doc.pageWidth * 0.08;

  const t: Template = {
    ...base,
    id: "custom",
    name: "From my upload",
    for: docType,
    font: {
      body: fontFamily(mode(bodyItems, (i) => i.font ?? "")),
      heading: fontFamily(biggest.font),
      size: clamp(body, 7, 13),
    },
    page: {
      size: Math.abs(doc.pageWidth - 595) < 10 ? "A4" : "LETTER",
      x: clamp(
        Math.round(
          quantile(
            items.map((i) => i.x),
            0.02,
          ),
        ),
        12,
        72,
      ),
      y: clamp(
        Math.round(
          quantile(
            first.map((i) => i.y - i.size),
            0.01,
          ),
        ),
        12,
        72,
      ),
    },
    header: centred ? "center" : "left",
    density: leading < 1.22 ? "compact" : "normal",
  };
  return parseTemplate(t) ?? { ...base, id: "custom", name: "From my upload" };
};
