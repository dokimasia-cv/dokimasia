/**
 * @file src/lib/grade/layout.ts
 * @desc Reads layout facts from a parsed PDF: columns, photos, hidden text, skill bars, icon

 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { findGutter } from "../parse/columns";
import { parseDateRange } from "../parse/dates";
import { type Line, toLines } from "../parse/lines";
import { bodySize, headingName, isKnownHeading } from "../parse/sections";
import type { PdfDoc } from "../pdf/types";
import type { LayoutFacts } from "./types";

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;

/**
 * Find lines set like the recognised section headings (same size, weight and case) whose name
 * is not a known one. The shared heading style must stand out from body text, or every bold
 * line would qualify.
 * @param lines - text lines of the document in reading order
 * @returns the unrecognised heading texts
 */
const oddHeadings = (lines: Line[]): string[] => {
  const size = bodySize(lines);
  const style = (l: Line) =>
    `${Math.round(l.size * 2) / 2}|${l.bold}|${l.text === l.text.toUpperCase()}`;
  const known = lines.filter((l) => headingName(l, size));
  if (known.length < 2) return [];
  const counts = new Map<string, number>();
  for (const l of known) counts.set(style(l), (counts.get(style(l)) ?? 0) + 1);
  const [common, n] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  // Headings must stand out from body text, or every bold line would qualify.
  const sample = known.find((l) => style(l) === common) ?? known[0];
  const distinct = sample.size > size + 0.5 || sample.text === sample.text.toUpperCase();
  if (n < 2 || !distinct) return [];
  const first = lines.indexOf(known[0]);
  return [
    ...new Set(
      lines
        .slice(first)
        .filter(
          (l) =>
            l.cells.length === 1 &&
            style(l) === common &&
            !isKnownHeading(l.text) &&
            l.text.split(/\s+/).length <= 4 &&
            /[A-Za-z]{3}/.test(l.text) &&
            !/\d{4}|[@,.:]/.test(l.text),
        )
        .map((l) => l.text),
    ),
  ];
};

/**
 * Measure a parsed PDF for layout problems: columns, photo, hidden or off-page text, skill
 * bars, icon glyphs, odd headings and a missing text layer.
 * @param doc - parsed PDF
 * @returns the layout facts the ATS rules read
 */
export const layoutFacts = (doc: PdfDoc): LayoutFacts => {
  const chars = doc.items.reduce((n, i) => n + i.str.trim().length, 0);
  const lines = toLines(doc);
  const gutter = Array.from({ length: doc.pages }, (_, i) =>
    findGutter(
      doc.items.filter((it) => it.page === i + 1),
      doc.pageWidth,
      doc.pageHeight,
    ),
  ).some((g) => g !== undefined);
  const mid = doc.pageWidth * 0.35;
  // A second column shows up as long prose cells that start right of centre.
  const rightProse = lines.filter((l) =>
    l.cells.some((c, i) => i > 0 && c.x > mid && c.text.length > 30 && !parseDateRange(c.text)),
  ).length;
  const margin = doc.pageHeight * 0.04;
  const contactInMargin = doc.items.some(
    (i) => EMAIL.test(i.str) && (i.y < margin || i.y > doc.pageHeight - margin),
  );
  const hasPhoto = doc.images.some((img) => {
    const ratio = img.w / img.h;
    return img.page === 1 && img.y < doc.pageHeight / 3 && ratio > 0.6 && ratio < 1.4 && img.w > 40;
  });
  // Hidden-keyword tricks: text under 2pt, or placed outside the page box.
  const tinyText = doc.items.filter(
    (i) =>
      i.str.trim() &&
      (i.size < 2 || i.x < -5 || i.x > doc.pageWidth || i.y < -5 || i.y > doc.pageHeight + 5),
  ).length;
  // Skill bars: several thin, wide images.
  const bars = doc.images.filter((img) => img.h < 12 && img.w > 30 && img.w / img.h > 4).length;
  const glyphs = doc.items.reduce(
    (n, i) => n + (i.str.match(/[\uE000-\uF8FF\uFFFD]/g)?.length ?? 0),
    0,
  );
  return {
    glyphs,
    oddHeadings: oddHeadings(lines),
    pages: doc.pages,
    tinyText,
    skillGraphics: bars >= 3,
    columns: gutter || rightProse >= 4,
    contactInMargin,
    imageOnly: chars < 20 * doc.pages,
    hasPhoto,
  };
};
