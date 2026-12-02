"use client";

import { Panel } from "@/components/panel";
import { CUSTOM_ID } from "@/lib/oa/custom";
import { MIN_JUSTIFICATION, canReveal, scopeDiff, scopeTotals } from "@/lib/oa/score";
import { TIERS, type Attempt, type Brief, type Decision, type DecisionAnswer, type ScopeChoice, type Tier } from "@/lib/oa/types";
import { AREA, BUTTON, Check, FOCUS, INPUT, LINK, PRIMARY } from "./ui";

export type StageProps = { brief: Brief; attempt: Attempt; update: (patch: Partial<Attempt>) => void };

const lines = (s: string) => s.split("\n").filter((l) => l.trim().length > 2).length;
const TIER_CLS: Record<Tier, string> = { must: "text-good", should: "text-warn", cut: "text-muted" };

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-1">
      {items.map((x) => (
        <li key={x} className="grid grid-cols-[1rem_1fr] gap-1">
          <span className="text-muted" aria-hidden="true">·</span>
          <span>{x}</span>
        </li>
      ))}
    </ul>
  );
}

export function BriefStage({ brief }: StageProps) {
  return (
    <div className="space-y-8">
      <Panel title="the brief">
        <div className="max-w-3xl space-y-5">
          {brief.sections.map((s) => (
            <section key={s.heading}>
              <h3 className="text-muted">{s.heading.toLowerCase()}</h3>
              {s.body && <p className="mt-1 whitespace-pre-wrap">{s.body}</p>}
              {s.items && <div className="mt-1"><Bullets items={s.items} /></div>}
            </section>
          ))}
          {brief.links?.map((l) => (
            <p key={l.href}>
              <a className={LINK} href={l.href} target="_blank" rel="noreferrer">{l.label} ↗</a>
            </p>
          ))}
        </div>
      </Panel>
      {brief.id !== CUSTOM_ID && (
        <div className="grid gap-8 md:grid-cols-2">
          <Panel title="constraints">
            <Bullets items={[`time limit: ${brief.timeLabel}`, ...brief.stack]} />
          </Panel>
          <Panel title="deliverables">
            <Bullets items={brief.deliverables} />
          </Panel>
          <Panel title="stated evaluation">
            <Bullets items={brief.criteria} />
          </Panel>
          <Panel title="ai policy">
            <p>{brief.aiPolicy}</p>
          </Panel>
        </div>
      )}
      <p className="text-xs text-muted">{brief.sourcePattern} Read it twice. The next step asks what it leaves open.</p>
    </div>
  );
}

export function ClarifyStage({ brief, attempt, update }: StageProps) {
  const enough = lines(attempt.assumptions) >= 3;
  const spotted = brief.ambiguities.filter((a) => attempt.spotted[a.id]).length;
  return (
    <div className="space-y-8">
      <Panel title="your assumptions">
        <label htmlFor="oa-assumptions" className="block max-w-3xl">
          What does the brief leave open? List each gap on its own line, with what you would assume or ask. Write yours before you see ours.
        </label>
        <textarea id="oa-assumptions" className={`${AREA} mt-3`} rows={10} value={attempt.assumptions} onChange={(e) => update({ assumptions: e.target.value })} placeholder={"- the brief does not say whether ...\n  I would assume ... and state it in the README"} />
        {!attempt.assumptionsRevealed && (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button type="button" className={PRIMARY} disabled={!enough} onClick={() => update({ assumptionsRevealed: true })}>reveal our list</button>
            {!enough && <span className="text-xs text-muted">Write at least three lines first.</span>}
          </div>
        )}
      </Panel>
      {attempt.assumptionsRevealed && (
        <Panel title="what we see left open">
          <p className="text-muted" aria-live="polite">Tick the ones you had. {spotted} of {brief.ambiguities.length} spotted.</p>
          <ul className="mt-4 space-y-5">
            {brief.ambiguities.map((a) => (
              <li key={a.id}>
                <Check checked={!!attempt.spotted[a.id]} onChange={(v) => update({ spotted: { ...attempt.spotted, [a.id]: v } })}>{a.question}</Check>
                <dl className="ml-7 mt-1 grid gap-x-3 gap-y-1 text-muted sm:grid-cols-[8rem_1fr]">
                  <dt>why it matters</dt>
                  <dd className="text-fg">{a.why}</dd>
                  <dt>strong candidate</dt>
                  <dd className="text-fg">{a.strong}</dd>
                </dl>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-muted">In a real assessment: ask the questions you can, early and in one message. For the rest, write the assumption in the README. An unstated assumption looks like a misread brief.</p>
        </Panel>
      )}
    </div>
  );
}

function TierPicker({ name, label, value, disabled, onChange }: { name: string; label: string; value?: Tier; disabled?: boolean; onChange: (t: Tier) => void }) {
  return (
    <fieldset className="flex gap-3" disabled={disabled}>
      <legend className="sr-only">Tier for {label}</legend>
      {TIERS.map((t) => (
        <label key={t} className={`flex cursor-pointer items-center gap-1 ${value === t ? TIER_CLS[t] : "text-muted"}`}>
          <input type="radio" className={`accent-[var(--accent)] ${FOCUS}`} name={name} checked={value === t} onChange={() => onChange(t)} />
          {t}
        </label>
      ))}
    </fieldset>
  );
}

export function ScopeStage({ brief, attempt, update }: StageProps) {
  const isCustom = brief.id === CUSTOM_ID;
  const totals = scopeTotals(brief.scope, attempt.scope, brief.timeLimit);
  const setChoice = (id: string, patch: Partial<ScopeChoice>) => update({ scope: { ...attempt.scope, [id]: { ...(attempt.scope[id] ?? { why: "" }), ...patch } } });
  const unsorted = brief.scope.filter((s) => !attempt.scope[s.id]?.tier).length;
  const cutsNoWhy = brief.scope.filter((s) => attempt.scope[s.id]?.tier === "cut" && !attempt.scope[s.id]?.why.trim()).length;
  const ready = brief.scope.length > 0 && unsorted === 0 && cutsNoWhy === 0;
  const diff = scopeDiff(brief.scope, attempt.scope);
  const revealed = attempt.scopeRevealed && !isCustom;
  const setFeature = (id: string, patch: { feature?: string; hours?: number }) => update({ customScope: attempt.customScope.map((f) => (f.id === id ? { ...f, ...patch } : f)) });

  return (
    <div className="space-y-8">
      <Panel title="scope against the clock">
        {brief.scopeNote && <p className="max-w-3xl">{brief.scopeNote}</p>}
        <p className="mt-2 max-w-3xl text-muted">
          Sort every feature into must, should or cut, with one line on why. Every cut needs a reason: that line goes in your README.
          {brief.timeLimit > 720 && ` The budget assumes about 6 focused hours a day.`}
        </p>

        <p className="sticky bottom-0 z-[5] mt-4 flex flex-wrap gap-x-5 gap-y-1 border-y border-line bg-bg py-2 tabular-nums" aria-live="polite">
          <span>
            must <span className={totals.over ? "text-bad" : "text-good"}>{+totals.must.toFixed(2)} h</span> of {+totals.budget.toFixed(2)} h budget
          </span>
          <span className="text-muted">should {+totals.should.toFixed(2)} h</span>
          <span className="text-muted">cut {+totals.cut.toFixed(2)} h</span>
          {totals.unsorted > 0 && <span className="text-muted">unsorted {+totals.unsorted.toFixed(2)} h</span>}
          {totals.over > 0 && <span className="text-bad">over by {totals.over} h: cut something</span>}
        </p>

        <ul className="mt-2 divide-y divide-line">
          {brief.scope.map((s) => {
            const choice = attempt.scope[s.id];
            const differs = revealed && choice?.tier && choice.tier !== s.tier;
            return (
              <li key={s.id} className="py-3">
                <div className="grid gap-x-4 gap-y-2 md:grid-cols-[1fr_4.5rem_13rem]">
                  {isCustom ? (
                    <>
                      <input aria-label="Feature" className={`${INPUT} min-w-0`} value={s.feature} onChange={(e) => setFeature(s.id, { feature: e.target.value })} />
                      <label className="flex items-center gap-1">
                        <input aria-label={`Hours for ${s.feature || "feature"}`} type="number" min={0} step={0.25} className={`${INPUT} w-14 tabular-nums`} value={s.hours} onChange={(e) => setFeature(s.id, { hours: Math.max(0, Number(e.target.value) || 0) })} />
                        <span className="text-muted">h</span>
                      </label>
                    </>
                  ) : (
                    <>
                      <span>{s.feature}</span>
                      <span className="tabular-nums text-muted">~{s.hours} h</span>
                    </>
                  )}
                  <TierPicker name={`tier-${s.id}`} label={s.feature} value={choice?.tier} onChange={(tier) => setChoice(s.id, { tier })} />
                </div>
                <div className="mt-2 flex gap-2">
                  <input aria-label={`Why, for ${s.feature || "feature"}`} className={`${INPUT} min-w-0 flex-1`} placeholder={choice?.tier === "cut" ? "why cut it (required)" : "one line: why"} value={choice?.why ?? ""} onChange={(e) => setChoice(s.id, { why: e.target.value })} />
                  {isCustom && <button type="button" className={BUTTON} aria-label={`Remove ${s.feature || "feature"}`} onClick={() => update({ customScope: attempt.customScope.filter((f) => f.id !== s.id) })}>×</button>}
                </div>
                {revealed && (
                  <p className="mt-2 grid grid-cols-[3.5rem_1fr] gap-2">
                    <span className={differs ? "text-warn" : "text-good"}>{differs ? "≠" : "="}</span>
                    <span>
                      our take: <span className={TIER_CLS[s.tier]}>{s.tier}</span>
                      <span className="block text-muted">{s.why}</span>
                    </span>
                  </p>
                )}
              </li>
            );
          })}
        </ul>

        {isCustom ? (
          <div className="mt-3">
            <button type="button" className={BUTTON} onClick={() => update({ customScope: [...attempt.customScope, { id: crypto.randomUUID(), feature: "", hours: 1 }] })}>add feature</button>
            <p className="mt-2 text-xs text-muted">List every feature the brief asks for, one per row, with your estimate. There is no reference answer for a pasted brief: the check is whether your musts fit the budget and every cut has a reason.</p>
          </div>
        ) : (
          !attempt.scopeRevealed && (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button type="button" className={PRIMARY} disabled={!ready} onClick={() => update({ scopeRevealed: true })}>reveal our take</button>
              {!ready && <span className="text-xs text-muted">{unsorted ? `${unsorted} left to sort.` : `${cutsNoWhy} ${cutsNoWhy === 1 ? "cut needs" : "cuts need"} a reason.`}</span>}
            </div>
          )
        )}
      </Panel>

      {revealed && (
        <Panel title="where you differ">
          {diff.length ? (
            <>
              <p className="text-muted">{diff.length} of {brief.scope.length} differ, largest effort first. A difference is not a mistake if your reason holds up. Could you defend each one to a reviewer?</p>
              <ul className="mt-3 space-y-1">
                {diff.map((d) => (
                  <li key={d.item.id} className="grid grid-cols-[9rem_1fr] gap-2">
                    <span className="tabular-nums">
                      <span className={TIER_CLS[d.yours]}>{d.yours}</span> <span className="text-muted">vs</span> <span className={TIER_CLS[d.ours]}>{d.ours}</span>
                    </span>
                    <span>
                      {d.item.feature} <span className="text-muted">~{d.item.hours} h</span>
                      {attempt.scope[d.item.id]?.why.trim() && <span className="block text-xs text-muted">you: {attempt.scope[d.item.id].why}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p>Your split matches ours on every item.</p>
          )}
          {totals.over > 0 && <p className="mt-3 text-bad">Your musts are {totals.over} h over the budget. Something has to move to should or cut before you start.</p>}
        </Panel>
      )}
    </div>
  );
}

function DecisionCard({ d, index, answer, onChange }: { d: Decision; index: number; answer: DecisionAnswer; onChange: (a: DecisionAnswer) => void }) {
  const chars = answer.why.trim().length;
  const whyId = `why-${d.id}`;
  const followId = `follow-${d.id}`;
  return (
    <Panel title={`decision ${index + 1}`}>
      <fieldset>
        <legend className="text-base">{d.question}</legend>
        <div className="mt-3 space-y-2">
          {d.options.map((o) => (
            <label key={o.id} className={`grid cursor-pointer grid-cols-[1.25rem_1fr] gap-2 ${answer.revealed && answer.pick !== o.id ? "text-muted" : ""}`}>
              <input type="radio" className={`mt-1 accent-[var(--accent)] ${FOCUS}`} name={`pick-${d.id}`} checked={answer.pick === o.id} disabled={answer.revealed} onChange={() => onChange({ ...answer, pick: o.id })} />
              <span>{o.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label htmlFor={whyId} className="mt-4 block text-muted">why this one, for this brief and this time limit?</label>
      <textarea id={whyId} className={`${AREA} mt-1`} rows={4} value={answer.why} onChange={(e) => onChange({ ...answer, why: e.target.value })} aria-describedby={`${whyId}-count`} />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        {!answer.revealed && <button type="button" className={PRIMARY} disabled={!canReveal(answer.pick, answer.why)} onClick={() => onChange({ ...answer, revealed: true })}>commit and reveal trade-offs</button>}
        <span id={`${whyId}-count`} className={`text-xs tabular-nums ${chars >= MIN_JUSTIFICATION ? "text-muted" : "text-warn"}`}>
          {chars}/{MIN_JUSTIFICATION} characters{!answer.pick && " · pick an option"}
        </span>
        {answer.revealed && <span className="text-xs text-muted">Your pick is locked. You can still edit the reasoning.</span>}
      </div>

      {answer.revealed && (
        <div className="mt-5 space-y-5 border-t border-line pt-4">
          <p className="text-muted">No option is simply correct. Each fits some constraints and costs something.</p>
          {d.options.map((o) => (
            <section key={o.id}>
              <h3>
                {answer.pick === o.id ? <span className="text-accent">▶ </span> : <span className="text-muted">· </span>}
                {o.label}
                {answer.pick === o.id && <span className="text-accent"> (your pick)</span>}
              </h3>
              <dl className="ml-4 mt-1 grid gap-x-3 gap-y-1 text-muted sm:grid-cols-[7rem_1fr]">
                <dt>fits when</dt>
                <dd className="text-fg">{o.when}</dd>
                <dt>cost</dt>
                <dd className="text-fg">{o.cost}</dd>
                <dt>signals</dt>
                <dd className="text-fg">{o.signals}</dd>
                <dt>edge case</dt>
                <dd className="text-fg">{o.edge}</dd>
              </dl>
            </section>
          ))}
          <div>
            <label htmlFor={followId} className="block">
              <span className="text-muted">follow-up an interviewer would ask: </span>
              {d.followUp}
            </label>
            <textarea id={followId} className={`${AREA} mt-2`} rows={4} value={answer.followUp} onChange={(e) => onChange({ ...answer, followUp: e.target.value })} />
          </div>
        </div>
      )}
    </Panel>
  );
}

const EMPTY: DecisionAnswer = { why: "", revealed: false, followUp: "" };

export function DecisionsStage({ brief, attempt, update }: StageProps) {
  const done = brief.decisions.filter((d) => attempt.decisions[d.id]?.revealed).length;
  return (
    <div className="space-y-8">
      <p className="max-w-3xl text-muted" aria-live="polite">
        Pick an option and justify it in at least {MIN_JUSTIFICATION} characters before the trade-offs appear. Write it the way you would say it to a reviewer. {done} of {brief.decisions.length} committed.
      </p>
      {brief.decisions.map((d, i) => (
        <DecisionCard key={d.id} d={d} index={i} answer={attempt.decisions[d.id] ?? EMPTY} onChange={(a) => update({ decisions: { ...attempt.decisions, [d.id]: a } })} />
      ))}
    </div>
  );
}
