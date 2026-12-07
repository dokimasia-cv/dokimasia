/**
 * @file tests/unit/lib/parse/linkedin.test.ts
 * @desc Reading a LinkedIn Save to PDF profile into a resume.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { describe, expect, test } from "vitest";
import { isLinkedIn, readLinkedIn } from "@/lib/parse/linkedin";
import { pdfToResume } from "@/lib/parse/to-resume";
import type { PdfDoc, PdfItem } from "@/lib/pdf/types";

/**
 * Build a text item on a given page.
 * @param page - page number
 * @param x - left edge
 * @param y - baseline position
 * @param size - font size
 * @param str - the text
 * @returns a PdfItem
 */
const at = (page: number, x: number, y: number, size: number, str: string): PdfItem => ({
  str,
  x,
  y,
  size,
  w: str.length * size * 0.5,
  bold: false,
  page,
});
/**
 * Build an item in the narrow sidebar column.
 * @param y - baseline position
 * @param size - font size
 * @param str - the text
 * @param page - page number
 * @returns a PdfItem
 */
const S = (y: number, size: number, str: string, page = 1) => at(page, 22, y, size, str);
/**
 * Build an item in the main column.
 * @param y - baseline position
 * @param size - font size
 * @param str - the text
 * @param page - page number
 * @returns a PdfItem
 */
const M = (y: number, size: number, str: string, page = 1) => at(page, 224, y, size, str);
/**
 * Build the Page N of 2 footer items LinkedIn prints on each page.
 * @param page - page number
 * @returns the footer items
 */
const footer = (page: number) =>
  ["Page", String(page), "of", "2"].map((s, i) => at(page, 384 + i * 12, 778, 9, s));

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
    const r = readLinkedIn(DOC);
    expect(r.basics.name).toBe("Ada Example");
    expect(r.basics.label).toBe("Backend engineer building payment systems | TypeScript, Postgres");
    expect(r.basics.location?.address).toBe("Berlin, Germany");
    expect(r.basics.email).toBe("ada@example.com");
    expect(r.basics.phone).toBe("+1 555 010 0199");
    expect(r.basics.profiles?.[0]).toEqual({
      network: "LinkedIn",
      url: "https://www.linkedin.com/in/ada-example-4b1a2c3d",
      username: "ada-example-4b1a2c3d",
    });
    expect(r.basics.url).toBe("https://ada.example");
    expect(r.skills?.map((s) => s.name)).toEqual(["TypeScript", "PostgreSQL"]);
    expect(r.certificates?.[0].name).toBe("AWS Certified Developer – Associate");
  });

  test("several roles under one company, across a page break", () => {
    const work = readLinkedIn(DOC).work!;
    expect(work.map((w) => [w.name, w.position, w.startDate, w.endDate])).toEqual([
      ["Example Pay", "Senior Engineer", "2024-01", undefined],
      ["Example Pay", "Engineer", "2021-08", "2023-12"],
      ["Tiny Startup", "Intern", "2020-06", "2020-08"],
    ]);
    expect(work[0].location).toBe("Berlin, Germany");
    expect(work[0].summary).toBe("Owns the ledger service.");
    expect(work[0].highlights).toEqual([
      "Cut settlement time from 2 days to 4 hours",
      "Moved 40 services to one queue",
    ]);
    expect(work[1].location).toBeUndefined();
  });

  test("education, and the app's PDF reader picks this parser", () => {
    expect(pdfToResume(DOC).education).toEqual([
      {
        institution: "Example University",
        studyType: "Bachelor of Science - BS",
        area: "Computer Science",
        startDate: "2017",
        endDate: "2021",
      },
    ]);
  });
});

// Laid out like a real export (coordinates copied, text made up): the sidebar's
// "Languages" heading sits on the same baseline as the first company name.
const SHARED_BASELINE: PdfDoc = {
  pages: 2,
  pageWidth: 612,
  pageHeight: 792,
  images: [],
  items: [
    S(54, 13, "Contact"),
    S(74, 10.5, "sam@example.dev"),
    S(98, 11, "www.linkedin.com/in/samexample"),
    S(113, 11, "(LinkedIn)"),
    S(126, 11, "example.dev"),
    at(1, 57, 126, 11, "(Personal)"),
    S(161, 13, "Top Skills"),
    S(180, 10.5, "Linux"),
    S(198, 10.5, "PostgreSQL"),
    S(250, 13, "Languages"),
    S(270, 10.5, "English"),
    at(1, 59, 270, 10.5, "(Native or Bilingual)"),
    M(66, 26, "Sam Example"),
    M(87, 12, "Founder @ VAULTCO"),
    M(102, 12, "Los Angeles Metropolitan Area"),
    M(140, 15.75, "Summary"),
    M(165, 12, "CS &amp; Math"),
    M(219, 15.75, "Experience"),
    M(250, 12, "VAULTCO"),
    M(266, 11.5, "Co-Founder & CEO"),
    M(280, 10.5, "April 2025 - Present"),
    at(1, 319, 280, 10.5, "(1 year 9 months)"),
    M(300, 10.5, "Copy protection for desktop apps."),
    M(357, 12, "Example Holdings"),
    M(373, 11.5, "Software Consultant"),
    M(387, 10.5, "March 2024 - Present"),
    M(408, 10.5, "Builds and hosting for 10+ clients."),
    M(464, 12, "lowerco"),
    M(480, 11.5, "Software Development Engineer"),
    M(495, 10.5, "March 2021 - March 2023"),
    M(509, 10.5, "United States"),
    M(531, 10.5, "Built 20+ tools."),
    M(569, 12, "SAMPLE INVESTMENTS LTD"),
    M(585, 11.5, "Associate"),
    M(600, 10.5, "September 2022 - February 2023"),
    M(614, 10.5, "Naperville, Illinois, United States"),
    M(636, 10.5, "Helped run a franchise."),
    M(747, 15.75, "Education"),
    ...footer(1),
    M(55, 12, "Example College", 2),
    M(73, 10.5, "Associate of Science - AS, Mathematics", 2),
    at(2, 412, 73, 10.5, "· (2024 - 2027)"),
    ...footer(2),
  ],
};

test("sidebar and main column on one baseline stay apart", () => {
  const r = readLinkedIn(SHARED_BASELINE);
  expect(r.work!.map((w) => [w.name, w.position, w.startDate, w.endDate])).toEqual([
    ["VAULTCO", "Co-Founder & CEO", "2025-04", undefined],
    ["Example Holdings", "Software Consultant", "2024-03", undefined],
    ["lowerco", "Software Development Engineer", "2021-03", "2023-03"],
    ["SAMPLE INVESTMENTS LTD", "Associate", "2022-09", "2023-02"],
  ]);
  expect(r.skills!.map((s) => s.name)).toEqual(["Linux", "PostgreSQL"]);
  expect(r.languages).toEqual([{ language: "English", fluency: "Native or Bilingual" }]);
  expect(r.basics.summary).toBe("CS & Math");
});

test("a LinkedIn export in Spanish reads the same way", () => {
  const doc: PdfDoc = {
    pages: 1,
    pageWidth: 612,
    pageHeight: 792,
    images: [],
    items: [
      S(54, 13, "Contactar"),
      S(74, 10.5, "ana@example.com"),
      S(92, 10.5, "+34 600 000 000 (Móvil)"),
      S(110, 11, "www.linkedin.com/in/ana-ejemplo (LinkedIn)"),
      S(186, 13, "Aptitudes principales"),
      S(206, 10.5, "TypeScript"),
      S(240, 13, "Idiomas"),
      S(260, 10.5, "Inglés (Full Professional)"),
      M(66, 26, "Ana Ejemplo"),
      M(87, 12, "Ingeniera backend"),
      M(102, 12, "Madrid, España"),
      M(155, 15.75, "Extracto"),
      M(175, 10.5, "Construyo sistemas de pago."),
      M(215, 15.75, "Experiencia"),
      M(235, 12, "Acme"),
      M(252, 11.5, "Ingeniera backend"),
      M(268, 10.5, "marzo de 2021 - actualidad (3 años 9 meses)"),
      M(284, 10.5, "Madrid"),
      M(320, 15.75, "Educación"),
      M(340, 12, "Universidad Complutense de Madrid"),
      M(356, 10.5, "Grado, Informática · (2014 - 2018)"),
      ...["Página", "1", "de", "1"].map((s, i) => at(1, 384 + i * 12, 778, 9, s)),
    ],
  };
  expect(isLinkedIn(doc)).toBe(true);
  const r = readLinkedIn(doc);
  expect(r.basics).toMatchObject({
    name: "Ana Ejemplo",
    email: "ana@example.com",
    phone: "+34 600 000 000",
  });
  expect(r.basics.summary).toBe("Construyo sistemas de pago.");
  expect(r.work?.[0]).toMatchObject({
    name: "Acme",
    position: "Ingeniera backend",
    startDate: "2021-03",
    location: "Madrid",
  });
  expect(r.education?.[0]).toMatchObject({ startDate: "2014", endDate: "2018" });
  expect(r.skills?.[0]?.name).toBe("TypeScript");
  expect(r.languages?.[0]?.language).toBe("Inglés");
});
