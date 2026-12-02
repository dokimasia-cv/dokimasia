import { atsRules } from "./ats";
import { contactRules } from "./contact";
import { flagRules } from "./flags";
import { impactRules } from "./impact";
import { larpRules } from "./larp";
import { regionalRules } from "./regional";
import { summaryRules } from "./summary";
import type { Rule } from "./types";
import { writingRules } from "./writing";

export const RULES: Rule[] = [
  ...atsRules,
  ...contactRules,
  ...regionalRules,
  ...writingRules,
  ...summaryRules,
  ...impactRules,
  ...larpRules,
  ...flagRules,
];

export type { Rule, RuleMeta } from "./types";
