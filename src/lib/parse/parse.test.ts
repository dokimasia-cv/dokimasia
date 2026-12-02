import { describe, expect, test } from "bun:test";
import type { PdfDoc, PdfItem } from "../pdf/types";
import { parseDateRange } from "./dates";
import { toLines } from "./lines";
import { pdfToResume } from "./to-resume";

// Approximates width as 0.5em per character, close enough for gap logic.
function item(str: string, x: number, y: number, size = 10, bold = false): PdfItem {
  return { str, x, y, w: str.length * size * 0.5, size, bold, page: 1 };
}

function doc(items: PdfItem[]): PdfDoc {
  return { items, images: [], pages: 1, pageWidth: 595, pageHeight: 842 };
}

describe("parseDateRange", () => {
  test("month name to present", () => {
    expect(parseDateRange("May 2025 – present")).toEqual({ start: "2025-05", end: undefined, current: true });
  });
  test("ISO months with trailing duration", () => {
    expect(parseDateRange("2021-03 - 2023-03 · 2 yrs")).toEqual({ start: "2021-03", end: "2023-03", current: false });
  });
  test("years with trailing note", () => {
    expect(parseDateRange("2024 - 2027 · Expected")).toEqual({ start: "2024", end: "2027", current: false });
  });
  test("capitalised Present", () => {
    expect(parseDateRange("Oct 2026 - Present")?.current).toBe(true);
  });
  test("prose is not a date", () => {
    expect(parseDateRange("Built 20+ tools in 2023 for clients")).toBeNull();
  });
});

describe("toLines", () => {
  test("collapses letter-spaced headings", () => {
    expect(toLines(doc([item("S K I L L S", 30, 100, 10, true)]))[0].text).toBe("SKILLS");
  });
  test("splits a far-right date into its own cell", () => {
    const [line] = toLines(doc([item("Engineer | Acme", 30, 100, 10, true), item("2020 - 2022", 480, 101)]));
    expect(line.cells.map((c) => c.text)).toEqual(["Engineer | Acme", "2020 - 2022"]);
  });
});

describe("pdfToResume", () => {
  const resume = pdfToResume(
    doc([
      item("Jane Doe", 30, 40, 24, true),
      item("Frontend Engineer", 30, 70, 11),
      item("jane@jane.dev | jane.dev | github.com/jane", 30, 90, 9),
      item("EXPERIENCE", 30, 130, 11, true),
      item("Frontend Engineer | Acme", 30, 150, 10, true),
      item("Jan 2022 - Present", 470, 150, 10),
      item("• Cut page load time by 40% for 2M users", 30, 165, 10),
      item("S K I L L S", 30, 200, 11, true),
      item("Languages: TypeScript, Go, SQL", 30, 220, 10),
    ]),
  );

  test("basics", () => {
    expect(resume.basics.name).toBe("Jane Doe");
    expect(resume.basics.email).toBe("jane@jane.dev");
    expect(resume.basics.url).toBe("https://jane.dev");
    expect(resume.basics.profiles?.[0].username).toBe("jane");
  });
  test("work entry with dates and highlight", () => {
    expect(resume.work).toEqual([
      {
        position: "Frontend Engineer",
        name: "Acme",
        startDate: "2022-01",
        highlights: ["Cut page load time by 40% for 2M users"],
      },
    ]);
  });
  test("skills keywords", () => {
    expect(resume.skills).toEqual([{ name: "Languages", keywords: ["TypeScript", "Go", "SQL"] }]);
  });
});
