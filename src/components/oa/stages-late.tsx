"use client";

import { Panel } from "@/components/panel";
import { decisionLog } from "@/lib/oa/markdown";
import { gaps, readiness } from "@/lib/oa/score";
import { RUBRIC_GROUPS, type ExplainAnswer } from "@/lib/oa/types";
import { download, slug } from "@/lib/render/download";
import { RepoCheck } from "./repo-check";
import type { StageProps } from "./stages";
import { Planner } from "./timer";
import { AREA, BUTTON, Bar, Check, PRIMARY, scoreClass } from "./ui";

export function exportLog({ brief, attempt }: Pick<StageProps, "brief" | "attempt">) {
  download(new Blob([decisionLog(brief, attempt)], { type: "text/markdown" }), `${slug(brief.title)}_decision_log.md`);
}

export function BuildStage({ brief, attempt, update }: StageProps) {
  const musts = brief.scope.filter((s) => attempt.scope[s.id]?.tier === "must");
  const shoulds = brief.scope.filter((s) => attempt.scope[s.id]?.tier === "should");
  const tick = (key: string, v: boolean) => update({ built: { ...attempt.built, [key]: v } });
  const row = (key: string, text: string) => (
    <li key={key}>
      <Check checked={!!attempt.built[key]} onChange={(v) => tick(key, v)}>{text}</Check>
    </li>
  );
  return (
    <div className="space-y-8">
      <p className="max-w-3xl text-muted">Now build it yourself, in your own editor. This page does not write code. Start the timer above, keep this checklist open, and come back when you are ready to review.</p>
      <Panel title="plan">
        <Planner phases={attempt.phases} timer={attempt.timer} limit={brief.timeLimit} onChange={(phases) => update({ phases })} />
      </Panel>
      <div className="grid gap-8 md:grid-cols-2">
        <Panel title="your musts">
          {musts.length ? <ul className="space-y-2">{musts.map((s) => row(`s:${s.id}`, `${s.feature} (~${s.hours} h)`))}</ul> : <p className="text-muted">Nothing marked must yet. Sort the scope first.</p>}
          {shoulds.length > 0 && (
            <>
              <h3 className="mt-4 text-muted">shoulds, only after every must</h3>
              <ul className="mt-2 space-y-2">{shoulds.map((s) => row(`s:${s.id}`, `${s.feature} (~${s.hours} h)`))}</ul>
            </>
          )}
        </Panel>
        <Panel title="before you send">
          <ul className="space-y-2">
            {brief.deliverables.map((d, i) => row(`d:${i}`, d))}
            {row("x:assumptions", "Assumptions and cuts are written in the README.")}
            {row("x:fresh", "Fresh clone, README steps only: it runs.")}
            {row("x:secrets", "No secrets in the repo or its history.")}
          </ul>
          <button type="button" className={`${BUTTON} mt-4`} onClick={() => exportLog({ brief, attempt })}>export decision log (.md)</button>
          <p className="mt-2 text-xs text-muted">Your assumptions, scope reasons and decisions as Markdown. Edit it into the README, in your own words.</p>
        </Panel>
      </div>
      {brief.criteria.length > 0 && (
        <Panel title="what they said they judge">
          <ul className="space-y-1">
            {brief.criteria.map((c) => (
              <li key={c} className="grid grid-cols-[1rem_1fr] gap-1">
                <span className="text-muted" aria-hidden="true">·</span>
                <span>{c}</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}

export function ReviewStage({ brief, attempt, update }: StageProps) {
  const score = readiness(brief.rubric, attempt.rubric);
  const open = gaps(brief.rubric, attempt.rubric);
  const total = brief.rubric.reduce((s, r) => s + r.weight, 0);
  const handled = brief.traps.filter((t) => attempt.traps[t.id]).length;
  return (
    <div className="space-y-8">
      <Panel title="readiness">
        <p className="text-base" aria-live="polite">
          <Bar value={score / 100} /> <span className={`tabular-nums ${scoreClass(score)}`}>{score}</span>
          <span className="text-muted">/100</span>
        </p>
        <p className="mt-1 text-xs text-muted">Share of checklist weight you ticked. It is a self-review: the score is only as honest as the ticks.</p>
        {open.length > 0 && (
          <>
            <h3 className="mt-4 text-muted">gaps, biggest first</h3>
            <ul className="mt-1 space-y-1">
              {open.slice(0, 6).map((r) => (
                <li key={r.id} className="grid grid-cols-[3.5rem_1fr] gap-2">
                  <span className="tabular-nums text-bad">−{Math.round((r.weight / total) * 100)}</span>
                  <span>
                    {r.text} <span className="text-xs text-muted">{r.group}</span>
                  </span>
                </li>
              ))}
            </ul>
            {open.length > 6 && <p className="mt-1 text-xs text-muted">+{open.length - 6} more below.</p>}
          </>
        )}
        <button type="button" className={`${BUTTON} mt-4`} onClick={() => exportLog({ brief, attempt })}>export decision log (.md)</button>
      </Panel>

      <Panel title="self-review checklist">
        <div className="space-y-5">
          {RUBRIC_GROUPS.map((g) => {
            const items = brief.rubric.filter((r) => r.group === g);
            if (!items.length) return null;
            return (
              <fieldset key={g}>
                <legend className="text-muted">{g}</legend>
                <ul className="mt-1 space-y-2">
                  {items.map((r) => (
                    <li key={r.id}>
                      <Check checked={!!attempt.rubric[r.id]} onChange={(v) => update({ rubric: { ...attempt.rubric, [r.id]: v } })}>
                        {r.text} <span className="text-xs text-muted tabular-nums">×{r.weight}</span>
                      </Check>
                    </li>
                  ))}
                </ul>
              </fieldset>
            );
          })}
        </div>
      </Panel>

      <Panel title="traps on this brief">
        <p className="text-muted" aria-live="polite">Common ways candidates lose points here. Tick each one you handled. {handled} of {brief.traps.length}.</p>
        <ul className="mt-3 space-y-3">
          {brief.traps.map((t) => (
            <li key={t.id}>
              <Check checked={!!attempt.traps[t.id]} onChange={(v) => update({ traps: { ...attempt.traps, [t.id]: v } })}>
                {t.text}
                <span className="block text-muted">{t.fix}</span>
              </Check>
            </li>
          ))}
        </ul>
      </Panel>

      <RepoCheck saved={attempt.repo} onSave={(repo) => update({ repo })} />
    </div>
  );
}

const MIN_ANSWER = 40;
const BLANK: ExplainAnswer = { answer: "", revealed: false };

export function ExplainStage({ brief, attempt, update }: StageProps) {
  const done = brief.explain.filter((q) => attempt.explain[q.id]?.revealed).length;
  return (
    <div className="space-y-8">
      <p className="max-w-3xl text-muted" aria-live="polite">
        Most take-homes end with a call where you explain your code. Answer about the code you actually wrote, out loud first if you can, then in writing. {done} of {brief.explain.length} answered.
      </p>
      {brief.explain.map((q, i) => {
        const a = attempt.explain[q.id] ?? BLANK;
        const set = (patch: Partial<ExplainAnswer>) => update({ explain: { ...attempt.explain, [q.id]: { ...a, ...patch } } });
        const id = `explain-${q.id}`;
        const short = a.answer.trim().length < MIN_ANSWER;
        return (
          <Panel key={q.id} title={`question ${i + 1}`}>
            <label htmlFor={id} className="block text-base">{q.question}</label>
            <textarea id={id} className={`${AREA} mt-3`} rows={5} value={a.answer} onChange={(e) => set({ answer: e.target.value })} />
            {a.revealed ? (
              <div className="mt-3 grid gap-x-3 gap-y-1 border-t border-line pt-3 sm:grid-cols-[10rem_1fr]">
                <span className="text-muted">a good answer covers</span>
                <span>{q.covers}</span>
              </div>
            ) : (
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <button type="button" className={PRIMARY} disabled={short} onClick={() => set({ revealed: true })}>show what a good answer covers</button>
                {short && <span className="text-xs text-muted">Write your answer first ({a.answer.trim().length}/{MIN_ANSWER}).</span>}
              </div>
            )}
          </Panel>
        );
      })}
    </div>
  );
}
