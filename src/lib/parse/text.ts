import type { PdfDoc, PdfItem } from "../pdf/types";
import type { Resume } from "../resume/types";
import { toLines } from "./lines";
import { isKnownHeading } from "./sections";
import { linesToResume } from "./to-resume";

const SIZE = 10;
const CHAR = SIZE * 0.5;
const MONTH = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?";
const POINT = `(?:\\d{4}-\\d{2}|\\d{1,2}/\\d{4}|${MONTH}\\s+\\d{4}|\\d{4})`;
// A date range at the end of a line, with whatever separates it from the text before.
const TAIL_DATES = new RegExp(
  `^(.*?\\S)[\\s,|(–—-]+(${POINT}\\s*(?:[-–—]|to)\\s*(?:${POINT}|present|current|now|ongoing))\\)?\\s*$`,
  "i",
);

// Plain text has no layout, so each line is laid out as the PDF parser expects to find it:
// the first line large (the name), known headings bold, and tabs, wide gaps, " | " and trailing dates as separate cells.
export const textToDoc = (text: string): PdfDoc => {
  const items: PdfItem[] = [];
  const rows = text.replace(/\r\n?/g, "\n").split("\n");
  let first = true;
  rows.forEach((raw, n) => {
    const line = raw.replace(/ /g, " ").trimEnd();
    if (!line.trim()) return;
    const heading = isKnownHeading(line.trim().replace(/:$/, ""));
    const dated = line.match(TAIL_DATES);
    const cells = (dated ? [dated[1], dated[2]] : [line])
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

// Pasted resume text to a JSON Resume, through the same line and section parser the PDF path uses.
export const textToResume = (text: string): Resume => {
  return linesToResume(toLines(textToDoc(text)));
};
