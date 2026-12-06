/**
 * @file tests/unit/lib/grade/layout.test.ts
 * @desc Layout facts read from a PDF: columns, hidden text, photos, skill bars, contact zone, scans.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { describe, expect, test } from "vitest";
import { layoutFacts } from "@/lib/grade/layout";
import type { PdfDoc, PdfImage, PdfItem } from "@/lib/pdf/types";

/**
 * Build a PDF text item at a position, with default size 10.
 * @param str - the text
 * @param x - left edge
 * @param y - baseline position
 * @param size - font size
 * @param bold - whether the item is bold
 * @returns a one-page PdfItem
 */
const item = (str: string, x: number, y: number, size = 10): PdfItem => ({
  str,
  x,
  y,
  w: str.length * size * 0.4,
  size,
  bold: false,
  page: 1,
});
/**
 * Build a one-page PDF image box.
 * @param x - left edge
 * @param y - top edge
 * @param w - width
 * @param h - height
 * @returns a PdfImage
 */
const img = (x: number, y: number, w: number, h: number): PdfImage => ({ x, y, w, h, page: 1 });
const prose = "a long sentence of real resume prose here";
const body = Array.from({ length: 16 }, (_, i) => item(prose, 30, 200 + i * 12));
/**
 * Build a one-page PDF document from text items and images.
 * @param items - text items, a block of body prose by default
 * @param images - images on the page
 * @returns a PdfDoc
 */
const doc = (items: PdfItem[] = body, images: PdfImage[] = []): PdfDoc => ({
  items,
  images,
  pages: 1,
  pageWidth: 612,
  pageHeight: 792,
});

describe("layoutFacts", () => {
  test("two prose columns vs one", () => {
    const right = Array.from({ length: 16 }, (_, i) => item(prose, 320, 200 + i * 12));
    expect(layoutFacts(doc([...body, ...right])).columns).toBe(true);
    expect(layoutFacts(doc()).columns).toBe(false);
  });
  test("tiny and off-page text is counted, normal text is not", () => {
    const hidden = [item("python", 30, 50, 1), item("kubernetes", 700, 50), item("go", 30, 900)];
    expect(layoutFacts(doc([...body, ...hidden])).tinyText).toBe(3);
    expect(layoutFacts(doc()).tinyText).toBe(0);
  });
  test("a portrait-sized image near the top is a photo, a wide banner is not", () => {
    expect(layoutFacts(doc(body, [img(450, 40, 80, 100)])).hasPhoto).toBe(true);
    expect(layoutFacts(doc(body, [img(0, 0, 612, 80)])).hasPhoto).toBe(false);
    expect(layoutFacts(doc(body, [img(450, 600, 80, 100)])).hasPhoto).toBe(false);
  });
  test("three thin bars are skill graphics, two are not", () => {
    const bars = [0, 1, 2].map((i) => img(300, 300 + i * 20, 60, 8));
    expect(layoutFacts(doc(body, bars)).skillGraphics).toBe(true);
    expect(layoutFacts(doc(body, bars.slice(0, 2))).skillGraphics).toBe(false);
  });
  test("email in the top margin vs in the body", () => {
    expect(layoutFacts(doc([...body, item("jo@example.com", 30, 10)])).contactInMargin).toBe(true);
    expect(layoutFacts(doc([...body, item("jo@example.com", 30, 100)])).contactInMargin).toBe(
      false,
    );
  });
  test("near-empty text layer is image-only", () => {
    expect(layoutFacts(doc([item("Jo Smith", 30, 40)])).imageOnly).toBe(true);
    expect(layoutFacts(doc()).imageOnly).toBe(false);
  });
});
