/**
 * @file src/lib/grade/rules/ats.ts
 * @desc Rules for what an applicant tracking system chokes on: image-only PDFs, columns, margin

 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { msg } from "@/i18n/msg";
import { maxPages } from "../region";
import { W } from "../weights";
import { capped, finding, rule } from "./types";

const SRC = "Research: ATS Internals";

export const atsRules = [
  rule(
    {
      id: "image-only",
      score: "ats",
      source: SRC,
    },
    (c) =>
      c.layout?.imageOnly
        ? [finding("image-only", W["image-only"], msg("rules.image-only.message"))]
        : [],
  ),
  rule(
    {
      id: "columns",
      score: "ats",
      source: SRC,
    },
    (c) => (c.layout?.columns ? [finding("columns", W.columns, msg("rules.columns.message"))] : []),
  ),
  rule(
    {
      id: "contact-margin",
      score: "ats",
      source: SRC,
    },
    (c) =>
      c.layout?.contactInMargin
        ? [finding("contact-margin", W["contact-margin"], msg("rules.contact-margin.message"))]
        : [],
  ),
  rule(
    {
      id: "pages",
      score: "ats",
      source: SRC,
    },
    (c) => {
      if (!c.layout) return [];
      const max = maxPages(c.region, c.stage, c.opts.docType);
      return c.layout.pages > max
        ? [
            finding(
              "pages",
              W.pages * (c.layout.pages - max),
              msg("rules.pages.message", { pages: c.layout.pages }),
            ),
          ]
        : [];
    },
  ),
  rule(
    {
      id: "photo",
      score: "ats",
      source: SRC,
    },
    (c) => (c.layout?.hasPhoto ? [finding("photo", W.photo, msg("rules.photo.message"))] : []),
  ),
  rule(
    {
      id: "hidden-text",
      score: "ats",
      source: "Research: Grading Evidence",
    },
    (c) =>
      (c.layout?.tinyText ?? 0) >= 3
        ? [
            finding(
              "hidden-text",
              W["hidden-text"],
              msg("rules.hidden-text.message"),
              `${c.layout?.tinyText} items`,
            ),
          ]
        : [],
  ),
  rule(
    {
      id: "skill-graphics",
      score: "ats",
      source: SRC,
    },
    (c) =>
      c.layout?.skillGraphics
        ? [finding("skill-graphics", W["skill-graphics"], msg("rules.skill-graphics.message"))]
        : [],
  ),
  rule(
    {
      id: "sections-found",
      score: "ats",
      source: SRC,
    },
    (c) => {
      if (!c.layout) return [];
      const out = [];
      if (!c.resume.basics.email)
        out.push(finding("no-email", W["no-email"], msg("rules.no-email.message")));
      if (!c.resume.work?.length)
        out.push(finding("no-work", W["no-work"], msg("rules.no-work.message")));
      if (!c.resume.education?.length)
        out.push(finding("no-education", W["no-education"], msg("rules.no-education.message")));
      if (!c.resume.skills?.length)
        out.push(finding("no-skills", W["no-skills"], msg("rules.no-skills.message")));
      return out;
    },
  ),
  rule(
    {
      id: "icon-glyphs",
      score: "ats",
      source: SRC,
    },
    (c) =>
      (c.layout?.glyphs ?? 0) > 0
        ? [
            finding(
              "icon-glyphs",
              W["icon-glyphs"],
              msg("rules.icon-glyphs.message"),
              `${c.layout?.glyphs} characters`,
            ),
          ]
        : [],
  ),
  rule(
    {
      id: "odd-heading",
      score: "ats",
      source: SRC,
    },
    (c) => {
      const odd = c.layout?.oddHeadings ?? [];
      return odd.length
        ? [
            finding(
              "odd-heading",
              capped(odd.length, W["odd-heading"], W["odd-heading-cap"]),
              msg("rules.odd-heading.message"),
              odd.join(", "),
            ),
          ]
        : [];
    },
  ),
];
