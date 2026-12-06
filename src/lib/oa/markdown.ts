/**
 * @file src/lib/oa/markdown.ts
 * @desc Turns a practice attempt into a Markdown decision log, written so sections can be
 *       pasted into a README.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { gaps, readiness, scopeTotals } from "./score";
import { type Attempt, type Brief, TIERS } from "./types";

/**
 * Prefix every line of a string with a Markdown blockquote marker.
 * @param s - text to quote
 * @returns the quoted text
 */
const quote = (s: string) =>
  s
    .trim()
    .split("\n")
    .map((l) => `> ${l}`)
    .join("\n");
/**
 * Use a placeholder when a written answer is empty.
 * @param s - the answer
 * @param fallback - text to use when the answer is blank
 * @returns the trimmed answer or the fallback
 */
const or = (s: string, fallback = "_not written_") => s.trim() || fallback;

/**
 * Render the attempt as a decision log covering assumptions, scope, decisions, self-review gaps and explanations.
 * @param brief - the brief the attempt belongs to
 * @param a - the attempt to write up
 * @returns the Markdown document
 */
export const decisionLog = (brief: Brief, a: Attempt): string => {
  const out: string[] = [
    `# Decision log: ${brief.title}`,
    "",
    `${brief.timeLabel} · ${new Date(a.createdAt).toISOString().slice(0, 10)} · practice attempt`,
    "",
  ];

  out.push("## Assumptions", "", or(a.assumptions), "");
  const missed = brief.ambiguities.filter((x) => a.assumptionsRevealed && !a.spotted[x.id]);
  if (missed.length)
    out.push(
      "### Open questions I had not listed",
      "",
      ...missed.map((x) => `- ${x.question}`),
      "",
    );

  const totals = scopeTotals(brief.scope, a.scope, brief.timeLimit);
  out.push(
    "## Scope",
    "",
    `Budget ${totals.budget} h. Must ${totals.must} h, should ${totals.should} h, cut ${totals.cut} h.`,
    "",
  );
  for (const tier of TIERS) {
    const items = brief.scope.filter((s) => a.scope[s.id]?.tier === tier);
    if (!items.length) continue;
    out.push(
      `### ${tier[0].toUpperCase()}${tier.slice(1)}`,
      "",
      ...items.map(
        (s) =>
          `- ${s.feature} (${s.hours} h)${a.scope[s.id].why.trim() ? `: ${a.scope[s.id].why.trim()}` : ""}`,
      ),
      "",
    );
  }

  out.push("## Decisions", "");
  for (const d of brief.decisions) {
    const ans = a.decisions[d.id];
    const pick = d.options.find((o) => o.id === ans?.pick);
    out.push(`### ${d.question}`, "", `**Chosen:** ${pick?.label ?? "_not decided_"}`, "");
    if (ans?.why.trim()) out.push(ans.why.trim(), "");
    const others = d.options.filter((o) => o.id !== pick?.id);
    if (pick && others.length)
      out.push(`Considered: ${others.map((o) => o.label).join("; ")}.`, "");
    if (ans?.followUp.trim()) out.push(`**${d.followUp}**`, "", quote(ans.followUp), "");
  }

  const open = gaps(brief.rubric, a.rubric);
  out.push("## Self-review", "", `Readiness ${readiness(brief.rubric, a.rubric)}/100.`, "");
  if (open.length)
    out.push(
      "### Gaps, biggest first",
      "",
      ...open.map((r) => `- [ ] ${r.text} (${r.group}, weight ${r.weight})`),
      "",
    );
  const traps = brief.traps.filter((t) => !a.traps[t.id]);
  if (traps.length)
    out.push("### Traps not yet handled", "", ...traps.map((t) => `- [ ] ${t.text}`), "");

  const answered = brief.explain.filter((q) => a.explain[q.id]?.answer.trim());
  if (answered.length) {
    out.push("## Explain your code", "");
    for (const q of answered) out.push(`**${q.question}**`, "", quote(a.explain[q.id].answer), "");
  }
  return (
    out
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trimEnd() + "\n"
  );
};
