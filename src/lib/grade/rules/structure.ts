/**
 * @file src/lib/grade/rules/structure.ts
 * @desc Rules for resume structure: section order, word count, missing sections, empty entries,

 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { msg } from "@/i18n/msg";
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
              msg("rules.section-order.message"),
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
            msg("rules.length-words.message", {
              words,
              max,
              label: msg(`common.regions.${c.regionId}`),
            }),
          ),
        ];
      const entries = (c.resume.work?.length ?? 0) + (c.resume.projects?.length ?? 0);
      return entries && words < 60
        ? [finding("thin", W.thin, msg("rules.thin.message", { words }))]
        : [];
    },
  ),
  rule(
    {
      id: "sections",
      score: "professionalism",
      source: "Research: ATS Internals",
    },
    (c) => {
      if (c.layout) return [];
      const out = [];
      const any = c.resume.work?.length || c.resume.projects?.length;
      if (any && !c.resume.skills?.length)
        out.push(
          finding(
            "no-skills-section",
            W["no-skills-section"],
            msg("rules.no-skills-section.message"),
            undefined,
            {
              paths: ["skills"],
            },
          ),
        );
      if (any && !c.resume.education?.length && c.stage !== "experienced")
        out.push(
          finding(
            "no-education-section",
            W["no-education-section"],
            msg("rules.no-education-section.message"),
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
          c.layout ? msg("rules.empty-entry.parsed") : msg("rules.empty-entry.message"),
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
              msg("rules.project-no-tech.message"),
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
              msg("rules.high-school.message"),
              school.map((e) => e.text.trim()).join(", "),
              { paths: school.map((e) => `education[${e.i}]`) },
            ),
          ]
        : [];
    },
  ),
];
