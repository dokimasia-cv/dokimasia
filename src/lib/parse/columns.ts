/**
 * @file src/lib/parse/columns.ts
 * @desc Detects a two-column PDF layout and splits each page into header, left column and
 *       right column so text is read one column at a time.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { PdfDoc, PdfItem } from "../pdf/types";

/**
 * Find a vertical gutter: an x range in the middle of the page that no text crosses.
 * @param items - text items on one page
 * @param pageWidth - page width in points
 * @param pageHeight - page height, used to skip the top header band
 * @returns the gutter centre, or undefined for single-column pages
 */
export const findGutter = (
  items: PdfItem[],
  pageWidth: number,
  pageHeight = Infinity,
): number | undefined => {
  // Skip the top band: a centred name and contact row often span both columns.
  const top = Number.isFinite(pageHeight) ? pageHeight * 0.18 : 0;
  const body = items.filter((i) => i.str.trim() && i.y > top);
  if (body.length < 30) return undefined;
  const covered = new Uint16Array(Math.ceil(pageWidth) + 1);
  for (const i of body) {
    for (let x = Math.max(0, Math.floor(i.x)); x <= Math.min(pageWidth, Math.ceil(i.x + i.w)); x++)
      covered[x]++;
  }
  let best: [number, number] | undefined;
  let start = -1;
  for (let x = Math.floor(pageWidth * 0.2); x <= Math.ceil(pageWidth * 0.8); x++) {
    if (covered[x] === 0) {
      if (start < 0) start = x;
      if (!best || x - start > best[1] - best[0]) best = [start, x];
    } else start = -1;
  }
  if (!best || best[1] - best[0] < 8) return undefined;
  // Both sides need real text, or it is just a margin.
  const mid = (best[0] + best[1]) / 2;
  // Both sides need real prose, or it is a margin or a right-aligned date column.
  const prose = (side: PdfItem[]) => side.filter((i) => i.str.trim().length >= 30).length;
  const left = body.filter((i) => i.x + i.w / 2 < mid);
  const right = body.filter((i) => i.x + i.w / 2 >= mid);
  return prose(left) >= 5 && prose(right) >= 5 ? mid : undefined;
};

/**
 * Split each page into left and right columns when a gutter exists, so the parser reads one column at a time instead of straight across.
 * @param doc - the extracted PDF
 * @returns one document per page or per column
 */
export const splitColumns = (doc: PdfDoc): PdfDoc[] => {
  const out: PdfDoc[] = [];
  for (let p = 1; p <= doc.pages; p++) {
    const items = doc.items.filter((i) => i.page === p);
    const gutter = findGutter(items, doc.pageWidth, doc.pageHeight);
    if (gutter === undefined) {
      out.push({ ...doc, items });
      continue;
    }
    // Header band first, then the left column, then the right. The band ends at
    // the first row with text on both sides and nothing crossing the gutter.
    const rows = [...new Set(items.map((i) => Math.round(i.y)))].sort((a, b) => a - b);
    const split = rows.find((y) => {
      const row = items.filter((i) => Math.abs(i.y - y) <= 2);
      return (
        row.some((i) => i.x + i.w < gutter) &&
        row.some((i) => i.x > gutter) &&
        !row.some((i) => i.x < gutter && i.x + i.w > gutter)
      );
    });
    const top = (split ?? doc.pageHeight * 0.18) - 3;
    out.push({ ...doc, items: items.filter((i) => i.y <= top) });
    out.push({ ...doc, items: items.filter((i) => i.y > top && i.x < gutter) });
    out.push({ ...doc, items: items.filter((i) => i.y > top && i.x >= gutter) });
  }
  return out;
};
