import { type FontId, PRESETS, parseTemplate, type Template } from "@dokimasia/render";
import type { PdfDoc, PdfItem } from "../pdf/types";
import type { DocType } from "../resume/types";

// A custom template that comes close to an uploaded PDF: page size, margins, body
// size, font family, header alignment and spacing. Colours, borders, columns and
// images don't carry over, and only the three standard font families exist, so
// the result is a starting point, not a copy.

const SERIF =
  /times|serif|garamond|georgia|cambria|minion|palatino|baskerville|charter|book ?antiqua|libertin|caslon|^cm(r|bx|ti|csc|sl)\d|computer ?modern|lmroman/i;
const MONO = /courier|mono|consol|menlo|inconsolata|fira ?code|cmtt|lmmono/i;

export function fontFamily(name = ""): FontId {
  const n = name.replace(/^[A-Z]{6}\+/, "");
  return MONO.test(n) ? "courier" : SERIF.test(n) ? "times" : "helvetica";
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const half = (v: number) => Math.round(v * 2) / 2;

// The value that covers the most characters, so one big heading doesn't win.
function mode<T>(items: PdfItem[], key: (i: PdfItem) => T): T | undefined {
  const count = new Map<T, number>();
  for (const i of items) count.set(key(i), (count.get(key(i)) ?? 0) + i.str.length);
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0];
}

function quantile(xs: number[], q: number): number {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))] ?? 0;
}

export function templateFromPdf(doc: PdfDoc, docType: DocType): Template {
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
}
