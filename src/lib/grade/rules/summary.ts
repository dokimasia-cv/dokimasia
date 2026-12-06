/**
 * @file src/lib/grade/rules/summary.ts
 * @desc Rules for the summary and headline, plus the ceiling used to rescale the personality

 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { findSkill } from "../skills";
import { allWork, BUZZWORDS, countMatches } from "../text";
import { BASE } from "../types";
import { W } from "../weights";
import { finding, rule } from "./types";

const OBJECTIVE =
  /\b(?:seeking|looking for) (?:a|an) (?:challenging|rewarding|entry|position|role|opportunity)|opportunity to (?:grow|utilize|leverage)/i;
const SOFT_ADJECTIVES =
  /^(?:hard[- ]?working|team player|detail[- ]oriented|self[- ]starter|motivated|passionate|dedicated|reliable|punctual|fast learner|quick learner|people person|results[- ]driven)$/i;

/**
 * Pull out the numbers, names and real tools: the things only this person could have written.
 * The first word of the text does not count unless it is a number or a known skill, since
 * sentences start with a capital.
 * @param text - summary text
 * @returns the concrete tokens found
 */
const concreteTokens = (text: string): string[] => {
  const tokens = text.match(/\$?\d[\d,.]*[kKmM%+]?|\b[A-Z][\w.+#-]*[a-z0-9][\w.+#-]*\b/g) ?? [];
  return tokens.filter((tok, i) => i > 0 || /\d/.test(tok) || findSkill(tok));
};

/**
 * Give the best raw personality score a document can reach. A resume skips the summary rules
 * (unless a career change), so its ceiling is lower than a CV's. grade() rescales personality
 * by 100 / ceiling so a flawless document of either kind scores 100.
 * @param docType - resume or cv
 * @param stage - career stage
 * @returns the raw ceiling
 */
export const personalityCeiling = (docType: "resume" | "cv", stage: string): number => {
  const identity = W.label + 3 * W.project + W.links;
  const summary =
    docType === "resume" && stage !== "changer" ? 0 : W.summary + W["summary-concrete"];
  return BASE.personality + identity + summary;
};

export const summaryRules = [
  rule(
    {
      id: "summary",
      score: "personality",
      title: "Summary fits the document",
      why: "A one-page resume says who you are in the headline; a summary paragraph belongs on a CV, or on a resume for a career change.",
    },
    (c) => {
      const summary = c.resume.basics.summary?.trim();
      // Resumes lead with a headline; only career changers need the paragraph.
      if (c.opts.docType === "resume" && c.stage !== "changer") {
        return summary
          ? [
              finding(
                "summary-resume",
                W["summary-resume"],
                "Resumes usually skip the summary. Let the headline say it and spend the space on work.",
                summary.slice(0, 80),
              ),
            ]
          : [];
      }
      if (!summary)
        return [
          finding(
            "summary-missing",
            W["summary-missing"],
            "No summary. Two lines on what you build and for whom go a long way.",
          ),
        ];
      const out = [finding("summary", W.summary, "Has a summary.")];
      const buzz = countMatches(summary, BUZZWORDS);
      const concrete = concreteTokens(summary);
      if (concrete.length >= 3 && buzz.length <= 1)
        out.push(
          finding(
            "summary-concrete",
            W["summary-concrete"],
            "Summary is specific: names, numbers or tools.",
            concrete.slice(0, 6).join(", "),
          ),
        );
      if (buzz.length >= 2)
        out.push(
          finding(
            "summary-buzz",
            W["summary-buzz"] * buzz.length,
            "Summary leans on buzzwords.",
            buzz.join(", "),
          ),
        );
      if (OBJECTIVE.test(summary))
        out.push(
          finding(
            "objective",
            W.objective,
            "Generic objective statement. Say what you do, not what you want.",
          ),
        );
      return out;
    },
  ),
  rule(
    {
      id: "identity",
      score: "personality",
      title: "Headline, projects, links",
      why: "Named, clickable work makes you memorable.",
    },
    (c) => {
      const out = [];
      if (c.resume.basics.label)
        out.push(finding("label", W.label, "Headline says what you do.", c.resume.basics.label));
      else if (c.opts.docType === "resume")
        out.push(
          finding(
            "label-missing",
            W["label-missing"],
            "No headline. One line under your name saying what you do.",
          ),
        );
      const projects = (c.resume.projects ?? []).filter((p) => p.name);
      if (projects.length)
        out.push(
          finding(
            "projects",
            Math.min(projects.length, 3) * W.project,
            "Named projects.",
            projects.map((p) => p.name).join(", "),
          ),
        );
      const linked = [...(c.resume.projects ?? []), ...allWork(c.resume)].filter((e) => e.url);
      if (linked.length)
        out.push(
          finding("links", W.links, "Projects or work you can click.", `${linked.length} links`),
        );
      if ((c.resume.interests ?? []).some((i) => i.name))
        out.push(
          finding(
            "interests",
            W.interests,
            "Interests listed. They read as class and identity signals, so keep only ones that relate to the job.",
          ),
        );
      return out;
    },
  ),
  rule(
    {
      id: "soft-standalone",
      score: "personality",
      title: "Soft skills shown, not listed",
      why: "Adjectives like 'team player' in a list carry no evidence; show them in a bullet instead.",
      source: "Research: Grading Evidence",
    },
    (c) => {
      const listed = c.skills.terms.filter(
        (t) => SOFT_ADJECTIVES.test(t.trim()) || findSkill(t)?.kind === "soft",
      );
      if (!listed.length) return [];
      return [
        finding(
          "soft-standalone",
          Math.max(listed.length * W["soft-standalone"], W["soft-standalone-cap"]),
          "Soft skills listed with no evidence. Show them in a bullet instead.",
          listed.join(", "),
        ),
      ];
    },
  ),
];
