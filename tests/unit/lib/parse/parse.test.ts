/**
 * @file tests/unit/lib/parse/parse.test.ts
 * @desc PDF parsing: date ranges, line building and turning a document into a resume.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { describe, expect, test } from "vitest";
import { parseDateRange } from "@/lib/parse/dates";
import { toLines } from "@/lib/parse/lines";
import { pdfToResume } from "@/lib/parse/to-resume";
import type { PdfDoc, PdfItem } from "@/lib/pdf/types";

/**
 * Build a PDF text item at a position, estimating its width at half the font size per character.
 * @param str - the text
 * @param x - left edge
 * @param y - baseline position
 * @param size - font size
 * @param bold - whether the item is bold
 * @returns a one-page PdfItem
 */
const item = (str: string, x: number, y: number, size = 10, bold = false): PdfItem => {
  return { str, x, y, w: str.length * size * 0.5, size, bold, page: 1 };
};

/**
 * Wrap text items in a one-page A4 document.
 * @param items - text items
 * @returns a PdfDoc
 */
const doc = (items: PdfItem[]): PdfDoc => {
  return { items, images: [], pages: 1, pageWidth: 595, pageHeight: 842 };
};

describe("parseDateRange", () => {
  test("month name to present", () => {
    expect(parseDateRange("May 2025 – present")).toEqual({
      start: "2025-05",
      end: undefined,
      current: true,
    });
  });
  test("ISO months with trailing duration", () => {
    expect(parseDateRange("2021-03 - 2023-03 · 2 yrs")).toEqual({
      start: "2021-03",
      end: "2023-03",
      current: false,
    });
  });
  test("years with trailing note", () => {
    expect(parseDateRange("2024 - 2027 · Expected")).toEqual({
      start: "2024",
      end: "2027",
      current: false,
    });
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
    const [line] = toLines(
      doc([item("Engineer | Acme", 30, 100, 10, true), item("2020 - 2022", 480, 101)]),
    );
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

describe("template layouts", () => {
  const head = [item("Jane Doe", 200, 40, 24, true), item("jane@jane.dev", 200, 70, 9)];

  test("Jake style: title and dates, then company and location", () => {
    const r = pdfToResume(
      doc([
        ...head,
        item("Experience", 30, 120, 12, true),
        item("Research Assistant", 30, 140, 10, true),
        item("June 2020 - Present", 470, 140, 10),
        item("Texas A&M University", 30, 152, 10),
        item("College Station, TX", 470, 152, 10),
        item("• Built a REST API with Flask for 200 users", 40, 166, 10),
      ]),
    );
    expect(r.work?.[0]).toMatchObject({
      position: "Research Assistant",
      name: "Texas A&M University",
      location: "College Station, TX",
      startDate: "2020-06",
    });
  });

  test("Jake style education: school and location, then degree and dates", () => {
    const r = pdfToResume(
      doc([
        ...head,
        item("Education", 30, 120, 12, true),
        item("Southwestern University", 30, 140, 10, true),
        item("Georgetown, TX", 470, 140, 10),
        item("Bachelor of Arts in Computer Science", 30, 152, 10),
        item("Aug. 2018 - May 2021", 470, 152, 10),
      ]),
    );
    expect(r.education?.[0]).toMatchObject({
      institution: "Southwestern University",
      studyType: "Bachelor of Arts",
      area: "Computer Science",
      startDate: "2018-08",
      endDate: "2021-05",
    });
  });

  test("RenderCV style: 'Company, Role' header and dates beside the first bullet", () => {
    const r = pdfToResume(
      doc([
        ...head,
        item("Experience", 30, 120, 12, true),
        item("Nexus AI, Co-Founder & CTO", 30, 140, 10),
        item("San Francisco, CA", 470, 140, 10),
        item("• Raised $18M Series A led by Sequoia Capital", 40, 152, 10),
        item("June 2023 – present", 470, 152, 10),
      ]),
    );
    expect(r.work?.[0]).toMatchObject({
      position: "Co-Founder & CTO",
      name: "Nexus AI",
      startDate: "2023-06",
      highlights: ["Raised $18M Series A led by Sequoia Capital"],
    });
  });

  test("client engagements nest under the role above them", () => {
    const r = pdfToResume(
      doc([
        ...head,
        item("Experience", 30, 120, 12, true),
        item("Founder & Consultant | Acme Studio", 30, 140, 10, true),
        item("2024-03 - Present", 470, 140, 10),
        item("Runs a consultancy with 10+ clients.", 30, 152, 9),
        item("Select Client Engagements", 45, 164, 9, true),
        item("Shop Co", 45, 176, 10, true),
        item("Oct 2026 - Present", 470, 176, 10),
        item("Storefront with Stripe checkout.", 45, 188, 9),
        item("Gym Co", 45, 200, 10, true),
        item("May 2026 - May 2026", 470, 200, 10),
        item("Lead-gen site.", 45, 212, 9),
        item("Engineer | Big Corp", 30, 230, 10, true),
        item("2021-03 - 2023-03", 470, 230, 10),
        item("Built things.", 30, 242, 9),
      ]),
    );
    expect(r.work?.map((w) => w.name)).toEqual(["Acme Studio", "Big Corp"]);
    expect(r.work?.[0].engagementsTitle).toBe("Select Client Engagements");
    expect(r.work?.[0].engagements?.map((e) => [e.name, e.startDate])).toEqual([
      ["Shop Co", "2026-10"],
      ["Gym Co", "2026-05"],
    ]);
  });

  test("bold words inside body text become emphasis keywords", () => {
    const r = pdfToResume(
      doc([
        ...head,
        item("Experience", 30, 120, 12, true),
        item("Engineer | Big Corp", 30, 140, 10, true),
        item("2021-03 - 2023-03", 470, 140, 10),
        item("Built analytics on", 30, 152, 9),
        item("Cloudflare Workers", 114, 152, 9, true),
        item("for 45 events.", 198, 152, 9),
      ]),
    );
    expect(r.work?.[0].summary).toBe("Built analytics on Cloudflare Workers for 45 events.");
    expect(r.meta?.dokimasia?.emphasis).toEqual(["Cloudflare Workers"]);
  });
});
