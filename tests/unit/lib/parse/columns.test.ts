import { expect, test } from "vitest";
import { findGutter } from "@/lib/parse/columns";
import type { PdfItem } from "@/lib/pdf/types";

const line = (str: string, x: number, y: number): PdfItem => ({
  str,
  x,
  y,
  w: str.length * 4,
  size: 10,
  bold: false,
  page: 1,
});
const prose = "a long sentence of real resume prose here";

test("finds a gutter between two prose columns", () => {
  const items = Array.from({ length: 16 }, (_, i) => [
    line(prose, 30, 200 + i * 12),
    line(prose, 320, 200 + i * 12),
  ]).flat();
  expect(findGutter(items, 612, 792)).toBeGreaterThan(200);
});

test("a right-aligned date column is not a second column", () => {
  const items = Array.from({ length: 8 }, (_, i) => [
    line(prose, 30, 200 + i * 12),
    line("Jan 2020 - Present", 470, 200 + i * 12),
  ]).flat();
  expect(findGutter(items, 612, 792)).toBeUndefined();
});
