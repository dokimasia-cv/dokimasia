import { describe, expect, test } from "bun:test";
import type { PdfDoc, PdfItem } from "../pdf/types";
import { isLinkedIn, linkedInToResume } from "./linkedin";
import { pdfToResume } from "./to-resume";

// A made-up profile laid out the way LinkedIn's "Save to PDF" lays one out.
const at = (page: number, x: number, y: number, size: number, str: string): PdfItem => ({ str, x, y, size, w: str.length * size * 0.5, bold: false, page });
const S = (y: number, size: number, str: string, page = 1) => at(page, 22, y, size, str);
const M = (y: number, size: number, str: string, page = 1) => at(page, 224, y, size, str);
const footer = (page: number) => ["Page", String(page), "of", "2"].map((s, i) => at(page, 384 + i * 12, 778, 9, s));

const DOC: PdfDoc = {
  pages: 2,
  pageWidth: 612,
  pageHeight: 792,
  images: [],
  items: [
    S(54, 13, "Contact"),
    S(74, 10.5, "ada@example.com"),
    S(92, 10.5, "+1 555 010 0199 (Mobile)"),
    S(110, 11, "www.linkedin.com/in/ada-example-"),
    S(124, 11, "4b1a2c3d"),
    S(138, 11, "(LinkedIn)"),
    S(152, 11, "ada.example (Portfolio)"),
    S(186, 13, "Top Skills"),
    S(206, 10.5, "TypeScript"),
    S(224, 10.5, "PostgreSQL"),
    S(258, 13, "Certifications"),
    S(278, 10.5, "AWS Certified Developer – Associate"),
    M(66, 26, "Ada Example"),
    M(87, 12, "Backend engineer building payment systems |"),
    M(102, 12, "TypeScript, Postgres"),
    M(117, 12, "Berlin, Germany"),
    M(155, 15.75, "Summary"),
    M(180, 12, "I build payment backends."),
    M(230, 15.75, "Experience"),
    M(260, 12, "Example Pay"),
    M(276, 10.5, "3 years 4 months"),
    M(294, 11.5, "Senior Engineer"),
    M(309, 10.5, "January 2024 - Present (1 year)"),
    M(323, 10.5, "Berlin, Germany"),
    M(345, 10.5, "Owns the ledger service."),
    M(367, 10.5, "• Cut settlement time from 2 days to 4 hours"),
    M(389, 10.5, "• Moved 40 services to one queue"),
    M(420, 11.5, "Engineer"),
    M(435, 10.5, "August 2021 - December 2023 (2 years 5 months)"),
    M(456, 10.5, "Built the refunds API."),
    ...footer(1),
    M(60, 12, "Tiny Startup", 2),
    M(76, 11.5, "Intern", 2),
    M(91, 10.5, "June 2020 - August 2020 (3 months)", 2),
    M(130, 15.75, "Education", 2),
    M(156, 12, "Example University", 2),
    M(173, 10.5, "Bachelor of Science - BS, Computer Science · (2017 - 2021)", 2),
    ...footer(2),
  ],
};

describe("LinkedIn profile export", () => {
  test("is told apart from a resume", () => {
    expect(isLinkedIn(DOC)).toBe(true);
    expect(isLinkedIn({ ...DOC, items: DOC.items.filter((i) => i.x > 200) })).toBe(false);
  });

  test("header, contact and sidebar", () => {
    const r = linkedInToResume(DOC);
    expect(r.basics.name).toBe("Ada Example");
    expect(r.basics.label).toBe("Backend engineer building payment systems | TypeScript, Postgres");
    expect(r.basics.location?.address).toBe("Berlin, Germany");
    expect(r.basics.email).toBe("ada@example.com");
    expect(r.basics.phone).toBe("+1 555 010 0199");
    expect(r.basics.profiles?.[0]).toEqual({ network: "LinkedIn", url: "https://www.linkedin.com/in/ada-example-4b1a2c3d", username: "ada-example-4b1a2c3d" });
    expect(r.basics.url).toBe("https://ada.example");
    expect(r.skills?.map((s) => s.name)).toEqual(["TypeScript", "PostgreSQL"]);
    expect(r.certificates?.[0].name).toBe("AWS Certified Developer – Associate");
  });

  test("several roles under one company, across a page break", () => {
    const work = linkedInToResume(DOC).work!;
    expect(work.map((w) => [w.name, w.position, w.startDate, w.endDate])).toEqual([
      ["Example Pay", "Senior Engineer", "2024-01", undefined],
      ["Example Pay", "Engineer", "2021-08", "2023-12"],
      ["Tiny Startup", "Intern", "2020-06", "2020-08"],
    ]);
    expect(work[0].location).toBe("Berlin, Germany");
    expect(work[0].summary).toBe("Owns the ledger service.");
    expect(work[0].highlights).toEqual(["Cut settlement time from 2 days to 4 hours", "Moved 40 services to one queue"]);
    expect(work[1].location).toBeUndefined();
  });

  test("education, and the app's PDF reader picks this parser", () => {
    expect(pdfToResume(DOC).education).toEqual([
      { institution: "Example University", studyType: "Bachelor of Science - BS", area: "Computer Science", startDate: "2017", endDate: "2021" },
    ]);
  });
});
