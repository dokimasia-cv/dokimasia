import type { Resume } from "../resume/types";
import { splitSkills } from "./context";
import { SKILLS, TOOLING_DOMAINS, UNIVERSAL_DOMAINS, findSkill, mentions } from "./skills";
import { VAGUE, bullets, corpus } from "./text";
import { Tally, type GradeOptions, type Score } from "./types";

// Title words and the skill domains that should back them up.
const TITLE_DOMAINS: [RegExp, string[]][] = [
  [/\b(?:ml|machine learning|ai engineer|data scientist|deep learning)\b/i, ["ml"]],
  [/\bdata engineer/i, ["data"]],
  [/\bfront[- ]?end\b/i, ["frontend"]],
  [/\bback[- ]?end\b/i, ["backend", "data"]],
  [/\b(?:devops|sre|site reliability|platform engineer|cloud engineer)\b/i, ["devops", "cloud"]],
  [/\b(?:mobile|ios|android)\b/i, ["mobile"]],
  [/\b(?:security|pentest|penetration|cybersecurity)\b/i, ["security"]],
  [/\bgame (?:dev|developer|programmer)/i, ["game"]],
  [/\b(?:full[- ]?stack)\b/i, ["frontend", "backend"]],
];

const YEARS_WITH = /(\d{1,2})\+?\s*years?(?:\s+of)?(?:\s+experience)?\s+(?:with|in|using)\s+([A-Za-z][\w.+#-]*(?:\s[A-Z][\w.+#-]*)?)/g;

export function larp(resume: Resume, opts: GradeOptions): Score {
  const t = new Tally(0);
  const now = opts.now ?? new Date().getFullYear();
  const { terms, hard, soft } = splitSkills(resume);
  const text = corpus(resume);

  if (terms.length > 25) {
    const over = terms.length - 25 + Math.max(0, terms.length - 40);
    t.add("skill-count", Math.min(over, 40), `${terms.length} skills listed. Nobody is good at all of these.`);
  }

  const experts = (resume.skills ?? []).filter((s) => /expert|master|advanced|5\/5|10\/10/i.test(s.level ?? ""));
  if (experts.length >= 5) t.add("expert-everything", 10, `"Expert" on ${experts.length} skills.`, experts.map((s) => s.name).join(", "));

  const described = hard.filter((h) => !TOOLING_DOMAINS.has(findSkill(h)?.domain ?? ""));
  if (described.length >= 5) {
    const unused = described.filter((h) => !mentions(text, h));
    if (unused.length / described.length > 0.3) {
      t.add("unused-skills", Math.min(unused.length, 15), `${unused.length} skills never show up in your experience or projects.`, unused.join(", "));
    }
  }

  const title = [resume.basics.label, resume.work?.[0]?.position].filter(Boolean).join(" ");
  // Skills backed by the experience text count too, not just the skills list.
  const body = corpus(resume, false);
  const backed = SKILLS.filter((s) => s.kind === "hard" && mentions(body, s.name));
  const domains = new Set([...hard.map((h) => findSkill(h)?.domain), ...backed.map((s) => s.domain)].filter(Boolean));
  for (const [re, need] of TITLE_DOMAINS) {
    if (re.test(title) && !need.some((d) => domains.has(d))) {
      const examples = SKILLS.filter((s) => need.includes(s.domain)).slice(0, 3).map((s) => s.name);
      t.add("title-mismatch", 15, `Title claims ${title.match(re)?.[0]} but no matching skills (e.g. ${examples.join(", ")}).`, title);
      break;
    }
  }

  for (const m of text.matchAll(YEARS_WITH)) {
    const def = findSkill(m[2]);
    if (def?.since && Number(m[1]) > now - def.since) {
      t.add("tool-age", 15, `${m[1]} years of ${def.name}, which came out in ${def.since}.`, m[0]);
    }
  }

  const vague = bullets(resume).flatMap((b) => VAGUE.filter((v) => new RegExp(`\\b${v}\\b`, "i").test(b)));
  if (vague.length) t.add("vague", Math.min(vague.length * 2, 10), "Vague impact phrases.", [...new Set(vague)].join(", "));

  if (soft.length >= 5 && soft.length > hard.length) t.add("soft-heavy", 10, "More soft skills than hard skills.");
  const listed = new Set(hard.map((h) => findSkill(h)?.domain).filter((d): d is string => !!d && !UNIVERSAL_DOMAINS.has(d)));
  if (listed.size >= 5) t.add("scattered", 8, `Skills span ${listed.size} unrelated specialties.`, [...listed].join(", "));
  return t.result();
}
