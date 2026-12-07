/**
 * @file src/lib/grade/rules/skills.ts
 * @desc Rules for the skills section: self-rated levels, trivial skills, casing, duplicates and

 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { msg } from "@/i18n/msg";
import { canonicalSkill, casingHits } from "../casing";
import { findSkill, mentions, SKILLS } from "../skills";
import { W } from "../weights";
import { capped, finding, rule } from "./types";

const SRC = "Research: Grading Evidence";
const LEVEL =
  /\b(?:expert|advanced|intermediate|beginner|proficient|basic|novice)\b|\b\d{1,2}\s?\/\s?(?:5|10)\b|\d{2,3}\s?%|[★☆●○■□]{2,}/i;
// Concepts and platforms: named in bullets all the time without belonging in a skills list.
const NOT_TOOLS = new Set([
  "REST",
  "OAuth",
  "Machine Learning",
  "Deep Learning",
  "NLP",
  "LLMs",
  "Computer Vision",
  "Cryptography",
  "OSINT",
  "Android",
  "iOS",
  "Linux",
  "Git",
  "Penetration Testing",
  "Reverse Engineering",
  "Obfuscation",
  "WebSockets",
  "HTML",
  "CSS",
  "SQL",
]);
const TRIVIAL =
  /^(?:(?:ms|microsoft)[ -]?(?:office|word|powerpoint|outlook|teams)|word|powerpoint|outlook|google docs|typing|e-?mail|internet(?: research)?|web browsing|social media|zoom|slack)$/i;

type Term = { term: string; path: string };

/**
 * List every skill term in the resume with the path it came from. A group with keywords gives
 * its keywords; otherwise its name counts.
 * @param c - object holding the resume
 * @returns each term with its path
 */
const terms = (c: { resume: import("../../resume/types").Resume }): Term[] => {
  return (c.resume.skills ?? []).flatMap((s, i) =>
    s.keywords?.length
      ? s.keywords.map((term) => ({ term, path: `skills[${i}].keywords` }))
      : s.name
        ? [{ term: s.name, path: `skills[${i}].name` }]
        : [],
  );
};

export const skillRules = [
  rule(
    {
      id: "skill-levels",
      score: "professionalism",
      source: SRC,
    },
    (c) => {
      const rated = [
        ...(c.resume.skills ?? [])
          .map((s, i) => ({
            text: s.level ? `${s.name ?? ""}: ${s.level}` : "",
            path: `skills[${i}]`,
          }))
          .filter((s) => s.text),
        ...terms(c)
          .filter((t) => LEVEL.test(t.term))
          .map((t) => ({ text: t.term, path: t.path })),
      ];
      return rated.length >= 2
        ? [
            finding(
              "skill-bars",
              W["skill-bars"],
              msg("rules.skill-bars.message"),
              rated
                .slice(0, 5)
                .map((r) => r.text)
                .join(", "),
              { paths: [...new Set(rated.map((r) => r.path))] },
            ),
          ]
        : [];
    },
  ),
  rule(
    {
      id: "trivial-skill",
      score: "professionalism",
      source: SRC,
    },
    (c) => {
      const hits = terms(c).filter((t) => TRIVIAL.test(t.term.trim()));
      return hits.length
        ? [
            finding(
              "trivial-skill",
              capped(hits.length, W["trivial-skill"], W["trivial-skill-cap"]),
              msg("rules.trivial-skill.message"),
              hits.map((t) => t.term).join(", "),
              { paths: [...new Set(hits.map((t) => t.path))] },
            ),
          ]
        : [];
    },
  ),
  rule(
    {
      id: "skill-casing",
      score: "professionalism",
      source: SRC,
    },
    (c) => {
      const listed = terms(c);
      // An all-caps skills list is a style choice.
      const caps =
        listed.filter((t) => t.term.length > 3 && t.term === t.term.toUpperCase()).length >
        listed.length / 2;
      const inList = caps
        ? []
        : listed.flatMap((t) => {
            const to = canonicalSkill(t.term);
            return to ? [{ from: t.term.trim(), to, path: t.path }] : [];
          });
      const inProse = c.lines.flatMap((l) =>
        casingHits(l.text).map((h) => ({ ...h, path: l.path })),
      );
      const all = [...inList, ...inProse];
      if (!all.length) return [];
      const pairs = [...new Set(all.map((h) => `${h.from} -> ${h.to}`))];
      return [
        finding(
          "skill-casing",
          capped(pairs.length, W["skill-casing"], W["skill-casing-cap"]),
          msg("rules.skill-casing.message"),
          pairs.join(", "),
          { paths: [...new Set(all.map((h) => h.path))], fix: "tech-casing" },
        ),
      ];
    },
  ),
  rule(
    {
      id: "skill-duplicate",
      score: "professionalism",
      source: SRC,
    },
    (c) => {
      const seen = new Set<string>();
      const dupes = terms(c).filter((t) => {
        const k = t.term.trim().toLowerCase();
        if (!k) return false;
        if (seen.has(k)) return true;
        seen.add(k);
        return false;
      });
      return dupes.length
        ? [
            finding(
              "skill-duplicate",
              W["skill-duplicate"],
              msg("rules.skill-duplicate.message"),
              dupes.map((t) => t.term).join(", "),
              { paths: [...new Set(dupes.map((t) => t.path))], fix: "dedupe-skills" },
            ),
          ]
        : [];
    },
  ),
  rule(
    {
      id: "missing-skill",
      score: "hirability",
      source: SRC,
    },
    (c) => {
      if (!c.skills.terms.length) return [];
      const have = new Set(c.skills.terms.map((t) => findSkill(t)?.name ?? t.toLowerCase()));
      const listed = c.skills.terms.join(" , ");
      const text = c.points.map((p) => p.text).join("\n");
      const missing = SKILLS.filter(
        (s) =>
          s.kind === "hard" &&
          !NOT_TOOLS.has(s.name) &&
          !have.has(s.name) &&
          !mentions(listed, s.name) &&
          mentions(text, s.name),
      );
      return missing.length
        ? [
            finding(
              "missing-skill",
              0,
              msg("rules.missing-skill.message"),
              missing
                .slice(0, 8)
                .map((s) => s.name)
                .join(", "),
            ),
          ]
        : [];
    },
  ),
];
