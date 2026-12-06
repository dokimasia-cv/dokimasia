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

const BULLETS = new Set(["xyz", "real-figures", "verbs", "tutorial-clone", "scope"]);
const tag = (
  group: RuleGroup,
  rules: Rule[],
  pick?: (id: string) => RuleGroup | undefined,
): Rule[] =>
  rules.map((r) => ({
    ...r,
    meta: { ...r.meta, group: r.meta.group ?? pick?.(r.meta.id) ?? group },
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
