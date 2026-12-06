/**
 * @file src/lib/parse/lines.ts
 * @desc Groups PDF text items into lines and cells, keeping bold runs as Markdown so later
 *       steps can read headings, dates and fields.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { PdfDoc, PdfItem } from "../pdf/types";

// `rich` keeps bold runs inside mostly plain text as **markdown**.
export type Cell = { text: string; x: number; size: number; bold: boolean; rich?: string };

export type Line = {
  text: string;
  cells: Cell[];
  x: number;
  y: number;
  size: number;
  bold: boolean;
  page: number;
};

/**
 * Join letter-spaced words such as S K I L L S into SKILLS. Only touches runs of single letters.
 * @param text - line text
 * @returns the text with spaced runs collapsed
 */
export const collapseSpaced = (text: string): string => {
  return text.replace(/\b(?:[A-Za-z] ){2,}[A-Za-z]\b/g, (m) => m.replace(/ /g, ""));
};

/**
 * Merge the items of one cell into text, size and weight, with bold runs kept as Markdown in rich.
 * @param items - items that belong together, left to right
 * @returns the cell
 */
const buildCell = (items: PdfItem[]): Cell => {
  let text = "";
  let rich = "";
  let open = false;
  let boldChars = 0;
  let chars = 0;
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (i > 0) {
      const prev = items[i - 1];
      const gap = it.x - (prev.x + prev.w);
      const glued = /^[.,;:)\]!?%-]/.test(it.str) || /[([$-]$/.test(prev.str);
      if (gap > it.size * 0.15 && !glued && !text.endsWith(" ")) {
        text += " ";
        if (open && !it.bold) {
          rich += "**";
          open = false;
        }
        rich += " ";
      }
    }
    const str = it.str.replace(/\s+/g, " ");
    if (it.bold !== open && str.trim()) {
      // Markers hug the words, never the spaces around them.
      const lead = str.slice(0, str.length - str.trimStart().length);
      rich =
        (open ? `${rich.trimEnd()}**${rich.slice(rich.trimEnd().length)}` : rich) +
        lead +
        (open ? "" : "**");
      rich += str.slice(lead.length);
      open = it.bold;
    } else rich += str;
    text += it.str;
    chars += it.str.length;
    if (it.bold) boldChars += it.str.length;
  }
  if (open) rich = `${rich.trimEnd()}**`;
  const bold = boldChars / Math.max(chars, 1) > 0.6;
  const cell: Cell = {
    text: collapseSpaced(text.replace(/\s+/g, " ").trim()),
    x: items[0].x,
    size: Math.max(...items.map((i) => i.size)),
    bold,
  };
  if (!bold && boldChars > 0)
    cell.rich = rich
      .replace(/\s+/g, " ")
      .replace(/\*\*(\s*[^\s\w*]?)\*\*/g, "$1")
      .trim();
  return cell;
};

/**
 * Turn items on one baseline into lines. A wide gap, or a change in both size and weight, starts a new cell (date columns, skill chips, Company Role).
 * @param doc - the extracted PDF
 * @returns lines in reading order
 */
export const toLines = (doc: PdfDoc): Line[] => {
  const sorted = [...doc.items].sort((a, b) => a.page - b.page || a.y - b.y || a.x - b.x);
  const rows: PdfItem[][] = [];
  for (const it of sorted) {
    const row = rows[rows.length - 1];
    const ref = row?.[0];
    if (
      ref &&
      ref.page === it.page &&
      Math.abs(ref.y - it.y) <= Math.max(ref.size, it.size) * 0.4
    ) {
      row.push(it);
    } else {
      rows.push([it]);
    }
  }

  return rows
    .map((row) => {
      row.sort((a, b) => a.x - b.x);
      const groups: PdfItem[][] = [[row[0]]];
      for (let i = 1; i < row.length; i++) {
        const prev = row[i - 1];
        const it = row[i];
        const gap = it.x - (prev.x + prev.w);
        const current = groups[groups.length - 1];
        const styleShift = prev.bold !== it.bold && Math.abs(prev.size - it.size) >= 1;
        // "Kaunas University of Technology BSc Software Systems": a bold run of
        // two or more words followed by a capitalised plain run is two fields.
        const boldPrefixEnds =
          groups.length === 1 &&
          current.every((c) => c.bold) &&
          !it.bold &&
          current
            .map((c) => c.str)
            .join(" ")
            .trim()
            .split(/\s+/).length >= 2 &&
          /^[A-Z0-9]/.test(it.str.trim());
        if (gap > it.size * 1.5 || ((styleShift || boldPrefixEnds) && gap > 1)) groups.push([it]);
        else groups[groups.length - 1].push(it);
      }
      const cells = groups.map(buildCell).filter((c) => c.text);
      return {
        text: cells.map((c) => c.text).join(" | "),
        cells,
        x: cells[0]?.x ?? row[0].x,
        y: row[0].y,
        size: Math.max(...cells.map((c) => c.size)),
        bold: cells[0]?.bold ?? false,
        page: row[0].page,
      };
    })
    .filter((l) => l.cells.length > 0);
};
