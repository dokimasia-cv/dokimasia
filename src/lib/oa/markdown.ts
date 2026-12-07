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
const or = (s: string, fallback: string) => s.trim() || fallback;

/**
 * Render the attempt as a decision log covering assumptions, scope, decisions, self-review gaps and explanations.
 * @param brief - the brief the attempt belongs to
 * @param a - the attempt to write up
 * @param tr - formats a message under "oa.log" in the page's language
 * @returns the Markdown document
 */
export const decisionLog = (
  brief: Brief,
  a: Attempt,
  tr: (key: string, values?: Record<string, string | number>) => string,
): string => {
  const out: string[] = [
    tr("title", { title: brief.title }),
    "",
    tr("meta", { time: brief.timeLabel, date: new Date(a.createdAt).toISOString().slice(0, 10) }),
    "",
  ];

  out.push(tr("assumptions"), "", or(a.assumptions, tr("notWritten")), "");
  const missed = brief.ambiguities.filter((x) => a.assumptionsRevealed && !a.spotted[x.id]);
  if (missed.length) out.push(tr("missed"), "", ...missed.map((x) => `- ${x.question}`), "");

  const totals = scopeTotals(brief.scope, a.scope, brief.timeLimit);
  out.push(
    tr("scope"),
    "",
    tr("budget", {
      budget: totals.budget,
      must: totals.must,
      should: totals.should,
      cut: totals.cut,
    }),
    "",
  );
  for (const tier of TIERS) {
    const items = brief.scope.filter((s) => a.scope[s.id]?.tier === tier);
    if (!items.length) continue;
    out.push(
      tr(`tiers.${tier}`),
      "",
      ...items.map(
        (s) =>
          `${tr("feature", { feature: s.feature, hours: s.hours })}${a.scope[s.id].why.trim() ? `: ${a.scope[s.id].why.trim()}` : ""}`,
      ),
      "",
    );
  }

  out.push(tr("decisions"), "");
  for (const d of brief.decisions) {
    const ans = a.decisions[d.id];
    const pick = d.options.find((o) => o.id === ans?.pick);
    out.push(`### ${d.question}`, "", tr("chosen", { pick: pick?.label ?? tr("notDecided") }), "");
    if (ans?.why.trim()) out.push(ans.why.trim(), "");
    const others = d.options.filter((o) => o.id !== pick?.id);
    if (pick && others.length)
      out.push(tr("considered", { list: others.map((o) => o.label).join("; ") }), "");
    if (ans?.followUp.trim()) out.push(`**${d.followUp}**`, "", quote(ans.followUp), "");
  }

  const open = gaps(brief.rubric, a.rubric);
  out.push(tr("review"), "", tr("readiness", { n: readiness(brief.rubric, a.rubric) }), "");
  if (open.length)
    out.push(
      tr("gaps"),
      "",
      ...open.map((r) =>
        tr("gap", { text: r.text, group: tr(`groups.${r.group}`), weight: r.weight }),
      ),
      "",
    );
  const traps = brief.traps.filter((t) => !a.traps[t.id]);
  if (traps.length) out.push(tr("traps"), "", ...traps.map((t) => `- [ ] ${t.text}`), "");

  const answered = brief.explain.filter((q) => a.explain[q.id]?.answer.trim());
  if (answered.length) {
    out.push(tr("explain"), "");
    for (const q of answered) out.push(`**${q.question}**`, "", quote(a.explain[q.id].answer), "");
  }
  return `${out
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trimEnd()}\n`;
};
