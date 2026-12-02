import { parseDateRange } from "../parse/dates";
import { findGutter } from "../parse/columns";
import { toLines } from "../parse/lines";
import type { PdfDoc } from "../pdf/types";
import type { LayoutFacts } from "./types";

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;

export function layoutFacts(doc: PdfDoc): LayoutFacts {
  const chars = doc.items.reduce((n, i) => n + i.str.trim().length, 0);
  const lines = toLines(doc);
  const gutter = Array.from({ length: doc.pages }, (_, i) => findGutter(doc.items.filter((it) => it.page === i + 1), doc.pageWidth, doc.pageHeight)).some((g) => g !== undefined);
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
    (i) => i.str.trim() && (i.size < 2 || i.x < -5 || i.x > doc.pageWidth || i.y < -5 || i.y > doc.pageHeight + 5),
  ).length;
  // Skill bars: several thin, wide images.
  const bars = doc.images.filter((img) => img.h < 12 && img.w > 30 && img.w / img.h > 4).length;
  return {
    pages: doc.pages,
    tinyText,
    skillGraphics: bars >= 3,
    columns: gutter || rightProse >= 4,
    contactInMargin,
    imageOnly: chars < 20 * doc.pages,
    hasPhoto,
  };
}
