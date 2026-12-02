import type { Resume } from "../resume/types";
import { findSkill } from "./skills";
import { BUZZWORDS, countMatches } from "./text";
import { Tally, type Score } from "./types";

const OBJECTIVE = /\b(?:seeking|looking for) (?:a|an) (?:challenging|rewarding|entry|position|role|opportunity)|opportunity to (?:grow|utilize|leverage)/i;

// Numbers, names and real tools: the things only this person could have written.
function concreteTokens(text: string): string[] {
  const tokens = text.match(/\$?\d[\d,.]*[kKmM%+]?|\b[A-Z][\w.+#-]*[a-z0-9][\w.+#-]*\b/g) ?? [];
  return tokens.filter((tok, i) => i > 0 || /\d/.test(tok) || findSkill(tok));
}

export function personality(resume: Resume): Score {
  const t = new Tally(40);
  const { basics } = resume;
  const summary = basics.summary?.trim();

  if (!summary) t.add("summary-missing", -5, "No summary. Two lines on what you build and for whom go a long way.");
  else {
    t.add("summary", 10, "Has a summary.");
    const buzz = countMatches(summary, BUZZWORDS);
    const concrete = concreteTokens(summary);
    if (concrete.length >= 3 && buzz.length <= 1) t.add("summary-concrete", 15, "Summary is specific: names, numbers or tools.", concrete.slice(0, 6).join(", "));
    if (buzz.length >= 2) t.add("summary-buzz", -4 * buzz.length, "Summary leans on buzzwords.", buzz.join(", "));
    if (OBJECTIVE.test(summary)) t.add("objective", -8, "Generic objective statement. Say what you do, not what you want.");
  }

  if (basics.label) t.add("label", 5, "Headline says what you do.", basics.label);

  const projects = (resume.projects ?? []).filter((p) => p.name);
  if (projects.length) t.add("projects", Math.min(projects.length, 3) * 5, "Named projects.", projects.map((p) => p.name).join(", "));
  const linked = [...(resume.projects ?? []), ...(resume.work ?? [])].filter((e) => e.url);
  if (linked.length) t.add("links", 5, "Projects or work you can click.", `${linked.length} links`);

  const interests = (resume.interests ?? []).filter((i) => i.name);
  if (interests.length) t.add("interests", 5, "Interests give a human hook.");
  return t.result();
}
