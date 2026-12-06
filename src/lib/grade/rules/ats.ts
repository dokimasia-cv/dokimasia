/**
 * @file src/lib/grade/rules/ats.ts
 * @desc Rules for what an applicant tracking system chokes on: image-only PDFs, columns, margin

 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { maxPages } from "../region";
import { W } from "../weights";
import { capped, finding, rule } from "./types";

const SRC = "Research: ATS Internals";

export const atsRules = [
  rule(
    {
      id: "image-only",
      score: "ats",
      title: "Selectable text",
      why: "Scanned or image-only PDFs read as blank to every parser.",
      source: SRC,
    },
    (c) =>
      c.layout?.imageOnly
        ? [
            finding(
              "image-only",
              W["image-only"],
              "No selectable text. An ATS sees a blank page. Export from the source, not a scan.",
            ),
          ]
        : [],
  ),
  rule(
    {
      id: "columns",
      score: "ats",
      title: "Single column",
      why: "Multi-column layouts are the most common parse failure.",
      source: SRC,
    },
    (c) =>
      c.layout?.columns
        ? [
            finding(
              "columns",
              W.columns,
              "Multi-column layout. Many parsers read straight across both columns.",
            ),
          ]
        : [],
  ),
  rule(
    {
      id: "contact-margin",
      score: "ats",
      title: "Contact outside header/footer",
      why: "Some parsers skip the page header and footer zones.",
      source: SRC,
    },
    (c) =>
      c.layout?.contactInMargin
        ? [
            finding(
              "contact-margin",
              W["contact-margin"],
              "Contact details sit in the page header/footer zone, which some parsers skip.",
            ),
          ]
        : [],
  ),
  rule(
    {
      id: "pages",
      score: "ats",
      title: "Page count",
      why: "Very long files get truncated or skimmed.",
      source: SRC,
    },
    (c) => {
      if (!c.layout) return [];
      const max = maxPages(c.region, c.stage, c.opts.docType);
      return c.layout.pages > max
        ? [finding("pages", W.pages * (c.layout.pages - max), `${c.layout.pages} pages.`)]
        : [];
    },
  ),
  rule(
    {
      id: "photo",
      score: "ats",
      title: "No images",
      why: "Images can confuse parsers.",
      source: SRC,
    },
    (c) => (c.layout?.hasPhoto ? [finding("photo", W.photo, "Images can confuse parsers.")] : []),
  ),
  rule(
    {
      id: "hidden-text",
      score: "ats",
      title: "No hidden text",
      why: "Tiny or off-page text is a known keyword-stuffing trick and recruiters treat it as dishonest.",
      source: "Research: Grading Evidence",
    },
    (c) =>
      (c.layout?.tinyText ?? 0) >= 3
        ? [
            finding(
              "hidden-text",
              W["hidden-text"],
              "Text that is tiny or outside the page. If this is hidden keywords, remove it.",
              `${c.layout?.tinyText} items`,
            ),
          ]
        : [],
  ),
  rule(
    {
      id: "skill-graphics",
      score: "ats",
      title: "No skill graphics",
      why: "Bars and dots carry no text, so a parser reads nothing.",
      source: SRC,
    },
    (c) =>
      c.layout?.skillGraphics
        ? [
            finding(
              "skill-graphics",
              W["skill-graphics"],
              "Skill bars or rating graphics. A parser reads nothing from them.",
            ),
          ]
        : [],
  ),
  rule(
    {
      id: "sections-found",
      score: "ats",
      title: "Standard sections",
      why: "Parsers look for standard headings like Experience, Education, Skills.",
      source: SRC,
    },
    (c) => {
      if (!c.layout) return [];
      const out = [];
      if (!c.resume.basics.email)
        out.push(finding("no-email", W["no-email"], "Parser could not find an email."));
      if (!c.resume.work?.length)
        out.push(finding("no-work", W["no-work"], "Parser could not find an experience section."));
      if (!c.resume.education?.length)
        out.push(
          finding("no-education", W["no-education"], "Parser could not find an education section."),
        );
      if (!c.resume.skills?.length)
        out.push(finding("no-skills", W["no-skills"], "Parser could not find a skills section."));
      return out;
    },
  ),
  rule(
    {
      id: "icon-glyphs",
      score: "ats",
      title: "No icon-font glyphs",
      why: "Icon fonts put private-use characters in the text layer. A parser reads them as junk next to your phone number and email.",
      source: SRC,
    },
    (c) =>
      (c.layout?.glyphs ?? 0) > 0
        ? [
            finding(
              "icon-glyphs",
              W["icon-glyphs"],
              "Icon-font or unmapped characters in the text. Use plain labels or none.",
              `${c.layout?.glyphs} characters`,
            ),
          ]
        : [],
  ),
  rule(
    {
      id: "odd-heading",
      score: "ats",
      title: "Standard heading names",
      why: "Parsers file content by heading. Under a heading they do not know, the content lands in the previous section or is dropped.",
      source: SRC,
    },
    (c) => {
      const odd = c.layout?.oddHeadings ?? [];
      return odd.length
        ? [
            finding(
              "odd-heading",
              capped(odd.length, W["odd-heading"], W["odd-heading-cap"]),
              "Section headings a parser may not recognise. Use names like Experience, Projects, Skills, Education.",
              odd.join(", "),
            ),
          ]
        : [];
    },
  ),
];
