/**
 * @file src/const/rule-groups.ts
 * @desc The order rule topics are listed in, shared by the grade view and the rule pages.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import type { RuleGroup } from "@/lib/grade/rules";

// By topic, so a reader can find "everything about dates" in one place. Names are under
// "how.groups" in grade.json.
export const GROUPS: RuleGroup[] = [
  "ats",
  "contact",
  "dates",
  "bullets",
  "skills",
  "structure",
  "consistency",
  "certs",
  "summary",
  "region",
  "honesty",
];
