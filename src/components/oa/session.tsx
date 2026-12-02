"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Panel } from "@/components/panel";
import { STAGES, newAttempt, touch, type Stage } from "@/lib/oa/attempt";
import { findBrief } from "@/lib/oa/briefs";
import { CUSTOM_ID, buildCustomBrief, detectMinutes, detectTopics, timeLabel } from "@/lib/oa/custom";
import { TOPIC_LABEL } from "@/lib/oa/pools";
import { progress } from "@/lib/oa/score";
import type { Attempt, Brief } from "@/lib/oa/types";
import { useAttempts } from "@/lib/oa/use-attempts";
import { BriefStage, ClarifyStage, DecisionsStage, ScopeStage, type StageProps } from "./stages";
import { BuildStage, ExplainStage, ReviewStage, exportLog } from "./stages-late";
import { Timer } from "./timer";
import { AREA, BUTTON, Bar, INPUT, LINK, PRIMARY, scoreClass } from "./ui";

const VIEW: Record<Stage, (p: StageProps) => React.ReactNode> = {
  brief: BriefStage,
  clarify: ClarifyStage,
  scope: ScopeStage,
  decisions: DecisionsStage,
  build: BuildStage,
  review: ReviewStage,
  explain: ExplainStage,
};
const STAGE_LABEL: Record<Stage, string> = { brief: "brief", clarify: "clarify", scope: "scope", decisions: "decisions", build: "build", review: "review", explain: "explain" };
const UNITS = { minutes: 1, hours: 60, days: 1440 } as const;
type Unit = keyof typeof UNITS;

const briefFor = (a: Attempt | null, base: Brief | undefined) => (a?.custom ? buildCustomBrief(a.custom, a.customScope) : base);

function PasteForm({ onStart }: { onStart: (custom: NonNullable<Attempt["custom"]>) => void }) {
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [amount, setAmount] = useState<string | null>(null);
  const [unit, setUnit] = useState<Unit | null>(null);
  const found = detectMinutes(text);
  // Until the user edits the limit, follow what the text says.
  const autoUnit: Unit = found ? (found >= 1440 ? "days" : found >= 60 ? "hours" : "minutes") : "hours";
  const u = unit ?? autoUnit;
  const value = amount ?? String(found ? +(found / UNITS[autoUnit]).toFixed(1) : 3);
  const minutes = Math.round((Number(value) || 0) * UNITS[u]);
  const topics = detectTopics(text);
  const ok = text.trim().length >= 80 && minutes > 0;

  return (
    <Panel title="paste your brief">
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (ok) onStart({ title: title.trim() || "Your brief", text: text.trim(), minutes }); }}>
        <label className="block">
          <span className="text-muted">title</span>
          <input className={`${INPUT} mt-1 block w-full`} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. inventory dashboard take-home" />
        </label>
        <label className="block">
          <span className="text-muted">assignment text</span>
          <textarea className={`${AREA} mt-1`} rows={14} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste the full assignment here." />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="oa-limit" className="text-muted">time limit</label>
          <input id="oa-limit" type="number" min={0} step="any" className={`${INPUT} w-20 tabular-nums`} value={value} onChange={(e) => setAmount(e.target.value)} />
          <select aria-label="Time limit unit" className={INPUT} value={u} onChange={(e) => setUnit(e.target.value as Unit)}>
            {(Object.keys(UNITS) as Unit[]).map((k) => (
              <option key={k} value={k}>{k}</option>
            ))}
          </select>
          {found && amount === null && unit === null && <span className="text-xs text-muted">read from the text: check it</span>}
        </div>
        <p className="text-muted" aria-live="polite">
          topics found: {topics.length ? topics.map((t) => TOPIC_LABEL[t]).join(", ") : "none yet"}
          <span className="block text-xs">Each topic adds one decision to the general set. Detection is by keyword, so it can miss or over-match.</span>
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className={PRIMARY} disabled={!ok}>start practice</button>
          {!ok && <span className="text-xs text-muted">Paste at least a few sentences and set a time limit.</span>}
        </div>
        <p className="text-xs text-muted">The text is stored in this browser only. Nothing is uploaded.</p>
      </form>
    </Panel>
  );
}

function AttemptList({ items, currentId, base, onOpen, onDelete }: { items: Attempt[]; currentId?: string; base?: Brief; onOpen: (id: string) => void; onDelete: (id: string) => void }) {
  const [confirm, setConfirm] = useState<string | null>(null);
  if (!items.length) return <p className="text-muted">No attempts yet.</p>;
  return (
    <ul className="divide-y divide-line">
      {items.map((a) => {
        const brief = briefFor(a, base);
        const pct = brief ? Math.round(progress(brief, a) * 100) : 0;
        const date = new Date(a.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
        return (
          <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
            <span className="tabular-nums">{date}</span>
            {a.custom && <span className="min-w-0 truncate">{a.custom.title}</span>}
            <span className="text-muted">stage {a.stage + 1}/{STAGES.length} · {pct}% worked</span>
            <span>
              readiness <span className={`tabular-nums ${scoreClass(a.readiness)}`}>{a.readiness}</span>
              <span className="text-muted">/100</span>
            </span>
            <span className="ml-auto flex gap-2">
              {a.id === currentId ? <span className="px-3 py-1 text-accent">open</span> : <button type="button" className={BUTTON} aria-label={`Open attempt from ${date}`} onClick={() => onOpen(a.id)}>open</button>}
              {confirm === a.id ? (
                <button type="button" className={`${BUTTON} text-bad`} onClick={() => { onDelete(a.id); setConfirm(null); }} onBlur={() => setConfirm(null)}>really delete?</button>
              ) : (
                <button type="button" className={BUTTON} aria-label={`Delete attempt from ${date}`} onClick={() => setConfirm(a.id)}>delete</button>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function Session({ briefId }: { briefId: string }) {
  const lib = useAttempts(briefId);
  const isCustom = briefId === CUSTOM_ID;
  const base = findBrief(briefId);
  const attempt = lib.current;
  const [showAttempts, setShowAttempts] = useState(false);
  const [pasting, setPasting] = useState(false);

  const custom = attempt?.custom;
  const customScope = attempt?.customScope;
  const brief = useMemo(() => (custom ? buildCustomBrief(custom, customScope) : base), [custom, customScope, base]);

  const header = (
    <>
      <p className="text-xs text-muted">
        <Link className={LINK} href="/oa/">← all briefs</Link>
      </p>
      <h1 className="mt-3 text-lg">{brief?.title ?? (isCustom ? "your own brief" : "unknown brief")}</h1>
      {brief && <p className="mt-1 text-muted">{isCustom ? `pasted brief · ${brief.timeLabel}` : `${brief.track} · ${brief.level} · ${brief.timeLabel}`}</p>}
    </>
  );

  if (!isCustom && !base) return <>{header}<p className="mt-6">This brief does not exist.</p></>;
  if (!lib.ready) return <>{header}<p className="mt-6 text-muted">loading…</p></>;

  const begin = (c?: Attempt["custom"]) => {
    lib.create(newAttempt(briefId, c?.minutes ?? base?.timeLimit ?? 180, c));
    setPasting(false);
    setShowAttempts(false);
  };

  if (!attempt || !brief || pasting) {
    return (
      <>
        {header}
        <div className="mt-8 space-y-8">
          {isCustom ? (
            <PasteForm onStart={begin} />
          ) : (
            base && (
              <Panel title="start">
                <p className="max-w-3xl">{base.summary}</p>
                <p className="mt-2 max-w-3xl text-muted">Seven steps: read the brief, list what it leaves open, sort the scope, commit to decisions, build on your own, review, explain. The app never writes the solution. Everything you write is saved in this browser.</p>
                <button type="button" className={`${PRIMARY} mt-4`} onClick={() => begin()}>start {lib.items.length ? "a new" : "an"} attempt</button>
              </Panel>
            )
          )}
          {(lib.items.length > 0 || pasting) && (
            <Panel title="past attempts">
              <AttemptList items={lib.items} base={base} onOpen={(id) => { lib.select(id); setPasting(false); }} onDelete={lib.remove} />
            </Panel>
          )}
        </div>
      </>
    );
  }

  const update = (patch: Partial<Attempt>) => lib.save(touch({ ...attempt, ...patch }, brief), "timer" in patch || "stage" in patch);
  const stage = Math.min(attempt.stage, STAGES.length - 1);
  const key = STAGES[stage];
  const View = VIEW[key];
  const go = (i: number) => {
    update({ stage: i });
    window.scrollTo({ top: 0 });
  };

  return (
    <>
      {header}
      <div className="sticky top-0 z-10 -mx-4 mt-6 space-y-2 border-b border-line bg-bg px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <div role="progressbar" aria-label="Session progress" aria-valuemin={1} aria-valuemax={STAGES.length} aria-valuenow={stage + 1} aria-valuetext={`step ${stage + 1} of ${STAGES.length}: ${STAGE_LABEL[key]}`}>
            <Bar value={(stage + 1) / STAGES.length} width={14} /> <span className="tabular-nums text-muted">{stage + 1}/{STAGES.length}</span>
          </div>
          <Timer timer={attempt.timer} limit={brief.timeLimit} onChange={(timer) => update({ timer })} />
        </div>
        <nav aria-label="Steps" className="flex flex-wrap gap-1">
          {STAGES.map((s, i) => (
            <button
              key={s}
              type="button"
              aria-current={i === stage ? "step" : undefined}
              className={`border px-3 py-1 ${i === stage ? "border-fg bg-fg text-bg" : "border-line text-muted hover:border-fg hover:text-fg"} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`}
              onClick={() => go(i)}
            >
              {i + 1} {STAGE_LABEL[s]}
            </button>
          ))}
        </nav>
      </div>

      <div className="mt-8">
        <View brief={brief} attempt={attempt} update={update} />
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-2">
        <button type="button" className={BUTTON} disabled={stage === 0} onClick={() => go(stage - 1)}>← back</button>
        {stage < STAGES.length - 1 ? (
          <button type="button" className={PRIMARY} onClick={() => go(stage + 1)}>next: {STAGE_LABEL[STAGES[stage + 1]]} →</button>
        ) : (
          <button type="button" className={PRIMARY} onClick={() => exportLog({ brief, attempt })}>export decision log (.md)</button>
        )}
        <span className="ml-auto flex flex-wrap gap-2">
          <button type="button" className={BUTTON} aria-expanded={showAttempts} onClick={() => setShowAttempts((v) => !v)}>attempts ({lib.items.length})</button>
          <button type="button" className={BUTTON} onClick={() => (isCustom ? setPasting(true) : begin())}>new attempt</button>
        </span>
      </div>
      {showAttempts && (
        <div className="mt-6">
          <Panel title="attempts">
            <AttemptList items={lib.items} currentId={attempt.id} base={base} onOpen={lib.select} onDelete={lib.remove} />
          </Panel>
        </div>
      )}
      <p className="mt-6 text-xs text-muted">Saved in this browser only. Practice tool: do not use it for help during a live assessment. {isCustom && `Limit: ${timeLabel(brief.timeLimit)}.`}</p>
    </>
  );
}
