/**
 * @file src/lib/grade/rules/index.ts
 * @desc Registry of every grading rule, each tagged with its topic group for the UI.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { atsRules } from "./ats";
import { bulletRules } from "./bullets";
import { certRules } from "./certs";
import { consistencyRules } from "./consistency";
import { contactRules } from "./contact";
import { dateRules } from "./dates";
import { flagRules } from "./flags";
import { impactRules } from "./impact";
import { larpRules } from "./larp";
import { regionalRules } from "./regional";
import { skillRules } from "./skills";
import { structureRules } from "./structure";
import { summaryRules } from "./summary";
import type { Rule, RuleGroup } from "./types";
import { writingRules } from "./writing";

// Checks that read English words. On a resume in another language they would misfire, so they
// are skipped and the grade says so.
const ENGLISH_ONLY = new Set([
  "gerund-opener",
  "filler",
  "verbs",
  "title-case",
  "first-person",
  "passive",
  "tense",
  "repeated-verb",
  "spelling",
  "spelling-variant",
  "reading-level",
  "ai-tell",
  "vague",
]);
const BULLETS = new Set(["xyz", "real-figures", "verbs", "tutorial-clone", "scope"]);
/**
 * Stamp each rule with its topic group. A rule's own group wins, then the picker, then the
 * default.
 * @param group - default group
 * @param rules - rules to tag
 * @param pick - optional per-rule group chooser by rule id
 * @returns copies of the rules with meta.group set
 */
const tag = (
  group: RuleGroup,
  rules: Rule[],
  pick?: (id: string) => RuleGroup | undefined,
): Rule[] =>
  rules.map((r) => ({
    ...r,
    meta: {
      ...r.meta,
      group: r.meta.group ?? pick?.(r.meta.id) ?? group,
      english: ENGLISH_ONLY.has(r.meta.id) || undefined,
    },
  }));

export const RULES: Rule[] = [
  ...tag("ats", atsRules),
  ...tag("contact", contactRules),
  ...tag("region", regionalRules, (id) =>
    id === "date-mixed" ? "dates" : id === "length" ? "structure" : undefined,
  ),
  ...tag("dates", dateRules),
  ...tag("bullets", writingRules),
  ...tag("bullets", bulletRules),
  ...tag("summary", summaryRules, (id) => (id === "soft-standalone" ? "skills" : undefined)),
  ...tag("structure", impactRules, (id) =>
    BULLETS.has(id)
      ? "bullets"
      : id === "skills-listed"
        ? "skills"
        : id === "seniority"
          ? "honesty"
          : undefined,
  ),
  ...tag("skills", skillRules),
  ...tag("structure", structureRules),
  ...tag("consistency", consistencyRules),
  ...tag("certs", certRules),
  ...tag("honesty", larpRules),
  ...tag("honesty", flagRules, (id) =>
    id === "gap" ? "dates" : id === "scanned" ? "ats" : undefined,
  ),
];

export type { Rule, RuleGroup, RuleMeta } from "./types";
