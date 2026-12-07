/**
 * @file src/lib/grade/rules/regional.ts
 * @desc Region-specific rules: photo norms, personal data, length limits and mixed date formats.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { msg } from "@/i18n/msg";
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
            msg("rules.photo-avoid.message", { label: msg(`common.regions.${c.regionId}`) }),
          ),
        ];
      if (rule === "expected" && !hasPhoto)
        return [
          finding(
            "photo-expected",
            W["photo-expected"],
            msg("rules.photo-expected.message", {
              label: msg(`common.regions.${c.regionId}`),
              doc: c.opts.docType,
            }),
          ),
        ];
      return [];
    },
  ),
  rule(
    {
      id: "personal-data",
      score: "professionalism",
      source: SRC,
    },
    (c) => {
      const m = c.corpus.match(SENSITIVE);
      return m && c.region.personalDataHurts
        ? [
            finding(
              "personal-data",
              W["personal-data"],
              msg("rules.personal-data.message", { label: msg(`common.regions.${c.regionId}`) }),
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
              msg("rules.length.message", {
                pages,
                label: msg(`common.regions.${c.regionId}`),
                max,
              }),
            ),
          ]
        : [];
    },
  ),
  rule(
    {
      id: "date-mixed",
      score: "professionalism",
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
        ? [finding("date-mixed", W["date-mixed"], msg("rules.date-mixed.message"))]
        : [];
    },
  ),
];
