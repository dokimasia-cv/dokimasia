/**
 * @file tests/unit/lib/parse/table-layout.test.ts
 * @desc Parsing resumes laid out as tables, plus date ranges, known headings and wrapped line joining.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { describe, expect, test } from "vitest";
import { parseDateRange } from "@/lib/parse/dates";
import { joinWrapped } from "@/lib/parse/entries";
import { isKnownHeading } from "@/lib/parse/sections";
import { pdfToResume } from "@/lib/parse/to-resume";
import type { PdfItem } from "@/lib/pdf/types";

/**
 * Build a PDF text item at a position, estimating its width at half the font size per character at size 11 by default.
 * @param str - the text
 * @param x - left edge
 * @param y - baseline position
 * @param size - font size
 * @param bold - whether the item is bold
 * @returns a one-page PdfItem
 */
const item = (str: string, x: number, y: number, size = 11, bold = false): PdfItem => {
  return { str, x, y, w: str.length * size * 0.5, size, bold, page: 1 };
};

// A table-style resume: name right of the phone, side-by-side headings, centred job blocks, dd/mm/yyyy dates.
const resume = pdfToResume({
  images: [],
  pages: 1,
  pageWidth: 595,
  pageHeight: 842,
  items: [
    item("Telephone: +44 7000 000000", 40, 40, 12),
    item("Alex Example", 360, 40, 30, true),
    item("1 High Street, Townsville", 40, 60, 12),
    item("Senior Software Engineer", 360, 60, 12),
    item("Email: alex@example.com", 40, 75, 12),
    item("Background Information", 120, 110, 30, true),
    item(
      "I build web platforms and the infrastructure under them for retail clients.",
      40,
      140,
      11,
    ),
    item("Software Skills", 60, 170, 16, true),
    item("Platform Skills", 360, 170, 16, true),
    item("• Frontend", 40, 190, 11),
    item("• Cloud", 360, 190, 11),
    item("-React, Next.js", 60, 205, 11),
    item("-Terraform, AWS", 380, 205, 11),
    item("Certification, Training", 60, 240, 16, true),
    item("Education", 400, 240, 16, true),
    item("• Cloud Architect Associate", 40, 260, 11),
    item("Completed", 420, 260, 10),
    item("Achieved on 07/02/2022", 60, 275, 11),
    item("BSc - Computing", 410, 275, 10),
    item("Example University", 410, 290, 10, true),
    item("Professional Experience", 120, 330, 30, true),
    item("Shopco Group", 250, 360, 14, true),
    item("Senior Software Engineer", 215, 377, 14),
    item("26/08/2023-Now", 250, 394, 11),
    item("• Moved checkout to Next.js for 3M monthly users", 40, 410, 11),
    item("Tech Utilised: TypeScript, Terraform", 100, 425, 11, true),
    item("Prior Experience", 240, 455, 14, true),
    item("Bankco Ltd- Cloud Platform Engineer 01/01/2022-13/06/2023", 40, 475, 11),
    item("-Software Engineering Apprentice 01/09/2019-01/01/2022", 200, 490, 11),
  ],
});

test("day-first dates read as year and month", () => {
  expect(parseDateRange("26/08/2025-Now")).toEqual({
    start: "2025-08",
    end: undefined,
    current: true,
  });
  expect(parseDateRange("08/26/2025 - 01/03/2026")?.start).toBe("2025-08");
});

test("header: the largest cell is the name, the role-like cell the title", () => {
  expect(resume.basics.name).toBe("Alex Example");
  expect(resume.basics.label).toBe("Senior Software Engineer");
  expect(resume.basics.phone).toBe("+44 7000 000000");
  expect(resume.basics.summary).toContain("web platforms");
});

test("side-by-side headings split their rows into two sections", () => {
  expect(resume.skills?.map((s) => [s.name, s.keywords])).toEqual([
    ["Frontend", ["React", "Next.js"]],
    ["Cloud", ["Terraform", "AWS"]],
  ]);
  expect(resume.certificates).toEqual([{ name: "Cloud Architect Associate", date: "2022-02" }]);
  expect(resume.education).toEqual([
    { institution: "Example University", studyType: "BSc - Computing" },
  ]);
});

test("stacked company, title and dates make one job; one-line and same-employer roles keep their text", () => {
  expect(resume.work?.map((w) => [w.name, w.position, w.startDate, w.endDate])).toEqual([
    ["Shopco Group", "Senior Software Engineer", "2023-08", undefined],
    ["Bankco Ltd", "Cloud Platform Engineer", "2022-01", "2023-06"],
    ["Bankco Ltd", "Software Engineering Apprentice", "2019-09", "2022-01"],
  ]);
  expect(resume.work?.[0].highlights).toEqual([
    "Moved checkout to Next.js for 3M monthly users Tech Utilised: TypeScript, Terraform",
  ]);
});

describe("headings and wrapped words (Dec 2026)", () => {
  test("student sections and joined names are known headings", () => {
    for (const h of [
      "LEADERSHIP & ACTIVITIES",
      "Student Organizations",
      "Community Service",
      "Extracurriculars",
      "Education and qualifications",
      "Clubs and Societies",
    ])
      expect(isKnownHeading(h)).toBe(true);
    expect(isKnownHeading("Leadership & Lunch")).toBe(false);
  });
  test("a word split at the line end is rejoined", () => {
    expect(joinWrapped(["experience in backend engi-", "neering and cloud"])).toBe(
      "experience in backend engineering and cloud",
    );
    expect(joinWrapped(["worked with", "Go."])).toBe("worked with Go.");
    expect(joinWrapped(["Python -", "and Go"])).toBe("Python - and Go");
  });
});
