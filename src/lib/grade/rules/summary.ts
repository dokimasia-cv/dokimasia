import { findSkill } from "../skills";
import { allWork, BUZZWORDS, countMatches } from "../text";
import { W } from "../weights";
import { finding, rule } from "./types";

const OBJECTIVE = /\b(?:seeking|looking for) (?:a|an) (?:challenging|rewarding|entry|position|role|opportunity)|opportunity to (?:grow|utilize|leverage)/i;
const SOFT_ADJECTIVES = /^(?:hard[- ]?working|team player|detail[- ]oriented|self[- ]starter|motivated|passionate|dedicated|reliable|punctual|fast learner|quick learner|people person|results[- ]driven)$/i;

// Numbers, names and real tools: the things only this person could have written.
function concreteTokens(text: string): string[] {
  const tokens = text.match(/\$?\d[\d,.]*[kKmM%+]?|\b[A-Z][\w.+#-]*[a-z0-9][\w.+#-]*\b/g) ?? [];
  return tokens.filter((tok, i) => i > 0 || /\d/.test(tok) || findSkill(tok));
}

export const summaryRules = [
  rule({ id: "summary", score: "personality", title: "Specific summary", why: "Two lines on what you build and for whom tell a reader who you are faster than anything else." }, (c) => {
    const summary = c.resume.basics.summary?.trim();
    if (!summary) return [finding("summary-missing", W["summary-missing"], "No summary. Two lines on what you build and for whom go a long way.")];
    const out = [finding("summary", W.summary, "Has a summary.")];
    const buzz = countMatches(summary, BUZZWORDS);
    const concrete = concreteTokens(summary);
    if (concrete.length >= 3 && buzz.length <= 1) out.push(finding("summary-concrete", W["summary-concrete"], "Summary is specific: names, numbers or tools.", concrete.slice(0, 6).join(", ")));
    if (buzz.length >= 2) out.push(finding("summary-buzz", W["summary-buzz"] * buzz.length, "Summary leans on buzzwords.", buzz.join(", ")));
    if (OBJECTIVE.test(summary)) out.push(finding("objective", W.objective, "Generic objective statement. Say what you do, not what you want."));
    return out;
  }),
  rule({ id: "identity", score: "personality", title: "Headline, projects, links", why: "Named, clickable work makes you memorable." }, (c) => {
    const out = [];
    if (c.resume.basics.label) out.push(finding("label", W.label, "Headline says what you do.", c.resume.basics.label));
    const projects = (c.resume.projects ?? []).filter((p) => p.name);
    if (projects.length) out.push(finding("projects", Math.min(projects.length, 3) * W.project, "Named projects.", projects.map((p) => p.name).join(", ")));
    const linked = [...(c.resume.projects ?? []), ...allWork(c.resume)].filter((e) => e.url);
    if (linked.length) out.push(finding("links", W.links, "Projects or work you can click.", `${linked.length} links`));
    if ((c.resume.interests ?? []).some((i) => i.name)) out.push(finding("interests", W.interests, "Interests give a human hook."));
    return out;
  }),
  rule({ id: "soft-standalone", score: "personality", title: "Soft skills shown, not listed", why: "Adjectives like 'team player' in a list carry no evidence; show them in a bullet instead.", source: "Research: Grading Evidence" }, (c) => {
    const listed = c.skills.terms.filter((t) => SOFT_ADJECTIVES.test(t.trim()) || findSkill(t)?.kind === "soft");
    if (!listed.length) return [];
    return [finding("soft-standalone", Math.max(listed.length * W["soft-standalone"], W["soft-standalone-cap"]), "Soft skills listed with no evidence. Show them in a bullet instead.", listed.join(", "))];
  }),
];
