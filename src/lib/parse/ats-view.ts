/**
 * @file src/lib/parse/ats-view.ts
 * @desc Shows what an applicant tracking system would pull from a resume: the form fields
 *       it fills in and, for a PDF, the text in the order it reads it.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { type Msg, msg } from "@/i18n/msg";
import type { PdfDoc } from "../pdf/types";
import type { Resume, Work } from "../resume/types";
import { splitColumns } from "./columns";
import { parseDateRange } from "./dates";
import { toLines } from "./lines";
import { isKnownHeading } from "./sections";

// What an applicant tracking system pulls out of a resume: the fields it fills
// into its application form, and, for a PDF, the text in the order it reads it.

/** One form field: its id (a key under "ats.fields" in grade.json) and what was read into it. */
export type AtsField = { id: string; value?: string | Msg };
/** One form section: its kind (a key under "ats.groups"), and a name read from the resume. */
export type AtsGroup = {
  kind: "contact" | "role" | "school" | "skills";
  name?: string;
  fields: AtsField[];
};

/**
 * Format a start and end date as a single range, using a question mark for a missing start and present for a missing end.
 * @param a - start date
 * @param b - end date
 * @returns the range text, or undefined when both are missing
 */
const range = (a?: string, b?: string): Msg | undefined =>
  a || b
    ? msg("grade.ats.range", { start: a ?? "?", end: b ?? msg("grade.ats.present") })
    : undefined;

/**
 * Turn a work entry into a group of ATS fields.
 * @param w - the work entry
 * @returns the group for that role
 */
const role = (w: Work): AtsGroup => {
  return {
    kind: "role",
    name: [w.position, w.name].filter(Boolean).join(" @ ") || undefined,
    fields: [
      { id: "jobTitle", value: w.position },
      { id: "company", value: w.name },
      { id: "dates", value: range(w.startDate, w.endDate) },
      { id: "location", value: w.location },
      {
        id: "description",
        value:
          [w.summary, ...(w.highlights ?? []).map((h) => `• ${h}`)].filter(Boolean).join("\n") ||
          undefined,
      },
    ],
  };
};

/**
 * Build the form an ATS fills from the resume. A blank value is a field it would leave empty.
 * @param r - the resume
 * @returns groups of labelled fields
 */
export const atsFields = (r: Resume): AtsGroup[] => {
  const b = r.basics;
  const loc = b.location;
  return [
    {
      kind: "contact",
      fields: [
        { id: "name", value: b.name },
        { id: "email", value: b.email },
        { id: "phone", value: b.phone },
        {
          id: "location",
          value:
            [loc?.address, loc?.city, loc?.region, loc?.countryCode].filter(Boolean).join(", ") ||
            undefined,
        },
        { id: "website", value: b.url },
        {
          id: "profiles",
          value:
            (b.profiles ?? []).map((p) => p.url ?? `${p.network}: ${p.username}`).join("\n") ||
            undefined,
        },
      ],
    },
    ...(r.work ?? []).flatMap((w) => [role(w), ...(w.engagements ?? []).map(role)]),
    ...(r.education ?? []).map((e) => ({
      kind: "school" as const,
      name: e.institution || undefined,
      fields: [
        { id: "school", value: e.institution },
        { id: "degree", value: e.studyType },
        { id: "field", value: e.area },
        { id: "dates", value: range(e.startDate, e.endDate) },
      ],
    })),
    {
      kind: "skills",
      fields: [
        {
          id: "skills",
          value:
            (r.skills ?? [])
              .flatMap((s) => [s.name, ...(s.keywords ?? [])])
              .filter(Boolean)
              .join(", ") || undefined,
        },
      ],
    },
  ];
};

/**
 * Split text into lowercase words of three or more letters or digits.
 * @param s - text to split
 * @returns the words
 */
const words = (s: string) => s.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [];

export type ReadLine = { text: string; page: number; kept: boolean };

/**
 * Return the PDF's text in reading order, with columns split the way the parser splits them. A line is kept when most of its words reached the parsed resume. The rest is text the parser dropped, which an ATS would likely drop too.
 * @param doc - the extracted PDF
 * @param r - the resume parsed from it
 * @returns lines with page and kept flag
 */
export const readingOrder = (doc: PdfDoc, r: Resume): ReadLine[] => {
  const known = new Set(words(JSON.stringify(r)));
  return splitColumns(doc)
    .flatMap(toLines)
    .map((l) => {
      if (isKnownHeading(l.text) || parseDateRange(l.text))
        return { text: l.text, page: l.page, kept: true };
      const w = words(l.text);
      const hit = w.filter((x) => known.has(x)).length;
      return { text: l.text, page: l.page, kept: !w.length || hit / w.length >= 0.5 };
    });
};

/**
 * Return the same text read straight across the page, the way a simple extractor reads it. Two columns come out interleaved.
 * @param doc - the extracted PDF
 * @returns the line texts
 */
export const naiveOrder = (doc: PdfDoc): string[] => {
  return toLines(doc).map((l) => l.text);
};
