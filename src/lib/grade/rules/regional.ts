/**
 * @file src/lib/grade/rules/regional.ts
 * @desc Region-specific rules: photo norms, personal data, length limits and mixed date formats.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { maxPages } from "../region";
import { W } from "../weights";
import { finding, rule } from "./types";

const SENSITIVE =
  /\b(?:date of birth|d\.o\.b|dob|born on|marital status|married(?![ \t]+[a-z])|nationality|religion|gender|sex:)\b/i;
const SRC = "Research: Grading Evidence (region norms)";

export const regionalRules = [
  rule(
    {
      id: "photo-rule",
      score: "professionalism",
      title: "Photo matches region",
      why: "Photos are expected in German and French CVs and a liability in US, UK, Australian and Singapore applications.",
      source: SRC,
    },
    (c) => {
      const hasPhoto =
        c.layout?.hasPhoto ?? c.resume.meta?.dokimasia?.hasPhoto ?? !!c.resume.basics.image;
      const rule = c.region.photo[c.opts.docType];
      if (rule === "avoid" && hasPhoto)
        return [
          finding(
            "photo-avoid",
            W["photo-avoid"],
            `${c.region.label}: a photo invites bias concerns and many recruiters discard these.`,
          ),
        ];
      if (rule === "expected" && !hasPhoto)
        return [
          finding(
            "photo-expected",
            W["photo-expected"],
            `${c.region.label} ${c.opts.docType === "cv" ? "CV" : "resume"}: a professional photo is expected.`,
          ),
        ];
      return [];
    },
  ),
  rule(
    {
      id: "personal-data",
      score: "professionalism",
      title: "Personal data",
      why: "Where employers cannot legally ask, including it invites bias and looks out of touch.",
      source: SRC,
    },
    (c) => {
      const m = c.corpus.match(SENSITIVE);
      return m && c.region.personalDataHurts
        ? [
            finding(
              "personal-data",
              W["personal-data"],
              `${c.region.label}: leave out birth date, marital status and nationality.`,
              m[0],
            ),
          ]
        : [];
    },
  ),
  rule(
    {
      id: "length",
      score: "professionalism",
      title: "Length fits stage and region",
      why: "US early-career resumes are expected on one page; longer only with 10+ years.",
      source: SRC,
    },
    (c) => {
      const pages = c.layout?.pages;
      const max = maxPages(c.region, c.stage, c.opts.docType);
      return pages && pages > max
        ? [
            finding(
              "length",
              W.length,
              `${pages} pages is long for this stage in ${c.region.label} (max ${max}).`,
            ),
          ]
        : [];
    },
  ),
  rule(
    {
      id: "date-mixed",
      score: "professionalism",
      title: "One date style",
      why: "Mixed date formats read as copy-pasted.",
      source: "Research: Grading Evidence",
    },
    (c) => {
      const dates = [
        ...(c.resume.work ?? []),
        ...(c.resume.education ?? []),
        ...(c.resume.projects ?? []),
      ]
        .flatMap((e) => [e.startDate, e.endDate])
        .filter((d): d is string => !!d);
      const styles = new Set(dates.map((d) => (d.length === 4 ? "year" : "month")));
      // JSON Resume stores ISO dates, so only a year/month mix is visible here.
      const yearOnlyWork = (c.resume.work ?? []).some((w) => w.startDate?.length === 4);
      return styles.size > 1 && yearOnlyWork
        ? [
            finding(
              "date-mixed",
              W["date-mixed"],
              "Some jobs show month and year, others only the year. Pick one.",
            ),
          ]
        : [];
    },
  ),
];
