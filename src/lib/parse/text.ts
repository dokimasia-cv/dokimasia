/**
 * @file src/lib/parse/text.ts
 * @desc Parses pasted resume text by laying it out as a fake one-page PDF and running it
 *       through the same line and section parser.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { foldSame } from "../lang";
import type { PdfDoc, PdfItem } from "../pdf/types";
import type { Resume } from "../resume/types";
import { OPEN, POINT, SEP } from "./dates";
import { toLines } from "./lines";
import { isKnownHeading } from "./sections";
import { linesToResume } from "./to-resume";

const SIZE = 10;
const CHAR = SIZE * 0.5;
// A date range at the end of a line, with whatever separates it from the text before.
const TAIL_DATES = new RegExp(
  `^(.*?\\S)[\\s,|(–—-]+(${POINT}\\s*${SEP}\\s*(?:${POINT}|${OPEN}))\\)?\\s*$`,
  "id",
);

/**
 * Lay plain text out as the PDF parser expects: the first line large as the name, known headings bold, and tabs, wide gaps, vertical bars and trailing dates as separate cells.
 * @param text - pasted resume text
 * @returns a one-page document of text items
 */
export const textToDoc = (text: string): PdfDoc => {
  const items: PdfItem[] = [];
  const rows = text.replace(/\r\n?/g, "\n").split("\n");
  let first = true;
  rows.forEach((raw, n) => {
    const line = raw.replace(/ /g, " ").trimEnd();
    if (!line.trim()) return;
    const heading = isKnownHeading(line.trim().replace(/:$/, ""));
    // Matched on folded text (same length), cut from the original so accents survive.
    const m = foldSame(line).match(TAIL_DATES);
    const at = m?.indices;
    const dated = at?.[1] && at[2] ? [line.slice(...at[1]), line.slice(...at[2])] : null;
    const cells = (dated ?? [line])
      .flatMap((part, i) => (i === 0 ? part.split(/\t+|\s{3,}|\s+\|\s+/) : [part]))
      .map((c) => c.trim())
      .filter(Boolean);
    let x = 40 + (raw.length - raw.trimStart().length) * CHAR;
    for (const str of heading ? [line.trim().replace(/:$/, "")] : cells) {
      const size = first ? SIZE * 2 : SIZE;
      items.push({
        str,
        x,
        y: 40 + n * SIZE * 1.4,
        w: str.length * size * 0.5,
        size,
        bold: heading,
        page: 1,
      });
      x += str.length * size * 0.5 + SIZE * 4;
    }
    first = false;
  });
  return {
    items,
    images: [],
    pages: 1,
    pageWidth: 612,
    pageHeight: Math.max(792, 80 + rows.length * SIZE * 1.4),
  };
};

/**
 * Parse pasted resume text into a JSON Resume, through the same line and section parser the PDF path uses.
 * @param text - pasted resume text
 * @returns the parsed resume
 */
export const textToResume = (text: string): Resume => {
  return linesToResume(toLines(textToDoc(text)));
};
