/**
 * @file src/lib/grade/rules/structure.ts
 * @desc Rules for resume structure: section order, word count, missing sections, empty entries,

 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { maxPages } from "../region";
import { mentions, SKILLS } from "../skills";
import { wordCount } from "../text";
import { W } from "../weights";
import { capped, finding, rule } from "./types";

const SRC = "Research: Grading Evidence";
const HIGH_SCHOOL =
  /\b(?:high school|secondary school|sixth form|gcse|a[- ]levels?|gymnasium|lyc[ée]e|abitur|hsc|ssc)\b/i;
const HIGHER =
  /\b(?:university|college|institute|polytechnic|b\.?s\.?c?|b\.?a|bachelor|master|m\.?s\.?c?|mba|ph\.?d|associate|diploma)\b/i;
// A dense page of 9 to 10 point text holds roughly this many words.
const WORDS_PER_PAGE = 650;

export const structureRules = [
  rule(
    {
      id: "section-order",
      score: "professionalism",
      title: "Strongest section first",
      why: "The top third of page one gets most of the reading time. With real work history, experience goes above education; students lead with education.",
      source: "Ladders eye-tracking (2018)",
    },
    (c) => {
      const order = c.resume.meta?.dokimasia?.sectionOrder;
      if (!order) return [];
      const [edu, work] = [order.indexOf("education"), order.indexOf("work")];
      const working =
        c.stage === "experienced" || (c.stage === "early" && (c.resume.work?.length ?? 0) >= 2);
      return working && edu >= 0 && work >= 0 && edu < work
        ? [
            finding(
              "section-order",
              W["section-order"],
              "Education sits above experience. Lead with the work.",
              undefined,
              { paths: ["education"], fix: "experience-first" },
            ),
          ]
        : [];
    },
  ),
  rule(
    {
      id: "word-count",
      score: "professionalism",
      title: "Length in words",
      why: "Without a PDF the page count is unknown, so length is judged by words: about 650 fit a dense page. Under 60 words leaves a reader nothing to go on.",
      source: SRC,
    },
    (c) => {
      const words = wordCount(`${c.corpus}\n${c.skills.terms.join(" ")}`);
      const max = maxPages(c.region, c.stage, c.opts.docType);
      if (!c.layout && words > max * WORDS_PER_PAGE)
        return [
          finding(
            "length-words",
            W["length-words"],
            `About ${words} words, more than fits on ${max} page${max === 1 ? "" : "s"} for this stage in ${c.region.label}.`,
          ),
        ];
      const entries = (c.resume.work?.length ?? 0) + (c.resume.projects?.length ?? 0);
      return entries && words < 60
        ? [
            finding(
              "thin",
              W.thin,
              `Only about ${words} words. Add what you did and what came of it.`,
            ),
          ]
        : [];
    },
  ),
  rule(
    {
      id: "sections",
      score: "professionalism",
      title: "Core sections present",
      why: "Readers look for skills and education by heading. From a PDF this is scored under ATS instead.",
      source: "Research: ATS Internals",
    },
    (c) => {
      if (c.layout) return [];
      const out = [];
      const any = c.resume.work?.length || c.resume.projects?.length;
      if (any && !c.resume.skills?.length)
        out.push(
          finding("no-skills-section", W["no-skills-section"], "No skills section.", undefined, {
            paths: ["skills"],
          }),
        );
      if (any && !c.resume.education?.length && c.stage !== "experienced")
        out.push(
          finding(
            "no-education-section",
            W["no-education-section"],
            "No education section.",
            undefined,
            { paths: ["education"] },
          ),
        );
      return out;
    },
  ),
  rule(
    {
      id: "empty-entry",
      score: "professionalism",
      title: "No empty entries",
      why: "An entry with no title or organisation is a leftover from a template or a parsing slip, and it renders as a blank line.",
      source: SRC,
    },
    (c) => {
      const r = c.resume;
      const empty = [
        ...(r.work ?? []).map((w, i) =>
          !w.name?.trim() && !w.position?.trim() ? `work[${i}]` : "",
        ),
        ...(r.education ?? []).map((e, i) => (!e.institution?.trim() ? `education[${i}]` : "")),
        ...(r.projects ?? []).map((p, i) => (!p.name?.trim() ? `projects[${i}]` : "")),
        ...(r.skills ?? []).map((s, i) =>
          !s.name?.trim() && !s.keywords?.some((k) => k.trim()) ? `skills[${i}]` : "",
        ),
      ].filter(Boolean);
      if (!empty.length) return [];
      // From a PDF this is usually the parser, not the writer, so it is shown and not scored.
      return [
        finding(
          "empty-entry",
          c.layout ? 0 : capped(empty.length, W["empty-entry"], W["empty-entry-cap"]),
          c.layout
            ? "Entries the parser could not read a title for. Check them in the edit tab."
            : "Entries with no title or organisation. Fill them in or remove them.",
          empty.join(", "),
          { paths: empty },
        ),
      ];
    },
  ),
  rule(
    {
      id: "project-no-tech",
      score: "hirability",
      title: "Projects name their stack",
      why: "A project is evidence for a skill only when it says what it was built with.",
      source: SRC,
    },
    (c) => {
      const bare = (c.resume.projects ?? [])
        .map((p, i) => ({ p, i }))
        .filter(({ p }) => {
          if (!p.name || p.keywords?.some((k) => k.trim())) return false;
          const text = [p.name, p.description, ...(p.highlights ?? [])].join("\n");
          return (
            wordCount(text) >= 4 &&
            !c.skills.hard.some((h) => mentions(text, h)) &&
            !SKILLS.some((s) => s.kind === "hard" && mentions(text, s.name))
          );
        });
      return bare.length
        ? [
            finding(
              "project-no-tech",
              capped(bare.length, W["project-no-tech"], W["project-no-tech-cap"]),
              "Project does not say what it is built with.",
              bare.map(({ p }) => p.name).join(", "),
              { paths: bare.map(({ i }) => `projects[${i}]`) },
            ),
          ]
        : [];
    },
  ),
  rule(
    {
      id: "high-school",
      score: "professionalism",
      title: "Drop high school",
      why: "Once a degree is listed, high school adds a line and no information.",
      source: SRC,
    },
    (c) => {
      const edu = (c.resume.education ?? []).map((e, i) => ({
        text: `${e.institution ?? ""} ${e.studyType ?? ""}`,
        i,
      }));
      const school = edu.filter(
        (e) => HIGH_SCHOOL.test(e.text) && !/\b(?:university|college of)\b/i.test(e.text),
      );
      const higher = edu.some((e) => !HIGH_SCHOOL.test(e.text) && HIGHER.test(e.text));
      return school.length && higher
        ? [
            finding(
              "high-school",
              W["high-school"],
              "High school listed next to a degree. Remove it.",
              school.map((e) => e.text.trim()).join(", "),
              { paths: school.map((e) => `education[${e.i}]`) },
            ),
          ]
        : [];
    },
  ),
];
