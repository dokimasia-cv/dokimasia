import type { GradeContext } from "../grade/context";
import { mentions } from "../grade/skills";
import type { Finding, Score } from "../grade/types";
import type { JobRequirements, Seniority } from "./types";

const LEVELS: Seniority[] = ["intern", "junior", "mid", "senior", "staff"];
const WEIGHTS = { required: 50, preferred: 15, years: 20, level: 15 };

// A skill the listing asks for can be partly shown by a close relative. The factor
// multiplies the relative's own credit. Only real overlap: Bun runs most Node.js code;
// calling a model API is building with LLMs; using an AI coding tool is not, so it earns little.
const RELATED: Record<string, [string, number][]> = {
  "Node.js": [["Bun", 0.8], ["Deno", 0.6]],
  LLMs: [["OpenAI API", 1], ["Anthropic API", 1], ["LangChain", 1], ["Hugging Face", 0.8], ["Claude Code", 0.3], ["GitHub Copilot", 0.3], ["Cursor", 0.3], ["OpenAI Codex", 0.3]],
  "Machine Learning": [["PyTorch", 1], ["TensorFlow", 1], ["scikit-learn", 1], ["Keras", 1]],
  Deno: [["Node.js", 0.6], ["Bun", 0.6]],
};

function f(id: string, delta: number, message: string, evidence?: string): Finding {
  return { id, delta: Math.round(delta * 10) / 10, message, evidence };
}

function candidateLevel(ctx: GradeContext, years: number): Seniority {
  if (ctx.stage === "student" && years < 1) return "intern";
  if (years < 2) return "junior";
  if (years < 5) return "mid";
  if (years < 8) return "senior";
  return "staff";
}

// Fit against one job, 0..100. Components a listing does not state are left out
// and the rest are scaled up, so a listing with no years still scores out of 100.
export function matchScore(ctx: GradeContext, job: { title: string; req: JobRequirements }): Score {
  const { req } = job;
  const listed = ctx.skills.terms.join("\n");
  const parts: { weight: number; ratio: number; finding: (pts: number) => Finding }[] = [];

  // Skills shown in experience earn full credit; skills only in the list earn 60%.
  const direct = (skill: string) => (mentions(ctx.body, skill) ? 1 : mentions(listed, skill) ? 0.6 : 0);
  const via = new Map<string, string>();
  const credit = (skill: string) => {
    let best = direct(skill);
    for (const [other, factor] of RELATED[skill] ?? []) {
      const c = direct(other) * factor;
      if (c > best) {
        best = c;
        via.set(skill, other);
      }
    }
    return best;
  };
  const note = (skills: string[]) => skills.map((s) => (via.has(s) ? `${s} (via ${via.get(s)})` : s)).join(", ");

  if (req.required.length) {
    const scored = req.required.map((s) => ({ s, c: credit(s) }));
    const ratio = scored.reduce((n, x) => n + x.c, 0) / scored.length;
    const missing = scored.filter((x) => x.c === 0).map((x) => x.s);
    const listOnly = scored.filter((x) => x.c > 0 && x.c < 1).map((x) => x.s);
    parts.push({
      weight: WEIGHTS.required,
      ratio,
      finding: (pts) =>
        f("required-skills", pts, `${scored.length - missing.length} of ${scored.length} required skills.${listOnly.length ? ` Partly shown: ${note(listOnly)}.` : ""}`, missing.length ? `missing: ${missing.join(", ")}` : undefined),
    });
  }
  if (req.preferred.length) {
    const found = req.preferred.filter((s) => credit(s) > 0);
    parts.push({
      weight: WEIGHTS.preferred,
      ratio: found.length / req.preferred.length,
      finding: (pts) => f("preferred-skills", pts, `${found.length} of ${req.preferred.length} nice-to-have skills.`, req.preferred.filter((s) => !found.includes(s)).join(", ") || undefined),
    });
  }

  const starts = (ctx.resume.work ?? []).map((w) => Number(w.startDate?.slice(0, 4))).filter((y) => y > 1900);
  const years = starts.length ? ctx.now - Math.min(...starts) : 0;
  if (req.years) {
    parts.push({
      weight: WEIGHTS.years,
      ratio: Math.min(1, years / req.years),
      finding: (pts) => f("years", pts, `About ${years} years of experience vs ${req.years}+ asked.`),
    });
  }
  if (req.seniority) {
    const gap = Math.abs(LEVELS.indexOf(candidateLevel(ctx, years)) - LEVELS.indexOf(req.seniority));
    parts.push({
      weight: WEIGHTS.level,
      ratio: gap === 0 ? 1 : gap === 1 ? 0.6 : 0.2,
      finding: (pts) => f("level", pts, gap === 0 ? `Level fits a ${req.seniority} role.` : `This is a ${req.seniority} role; your experience reads as ${candidateLevel(ctx, years)}.`),
    });
  }

  if (!parts.length) {
    return { score: 50, findings: [f("no-requirements", 0, "This listing names no tools, years or level we can check. Read it yourself.")] };
  }
  const total = parts.reduce((n, p) => n + p.weight, 0);
  const findings = parts.map((p) => p.finding((p.weight / total) * 100 * p.ratio));
  if (req.degree === "required" && !(ctx.resume.education ?? []).some((e) => /bachelor|bs|b\.s|bsc|ba|master|ms|msc|phd/i.test(`${e.studyType ?? ""}`))) {
    findings.push(f("degree", 0, "Listing asks for a degree; none found. Apply anyway if you have equivalent experience."));
  }
  const score = Math.round(findings.reduce((n, x) => n + x.delta, 0));
  return { score: Math.max(0, Math.min(100, score)), findings };
}
