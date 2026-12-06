/**
 * @file src/components/features/oa/stages.tsx
 * @desc The early take-home steps: brief, clarify, scope and decisions.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import type { ReactNode } from "react";
import {
  Badge,
  Button,
  Check,
  DotList,
  Field,
  HINT,
  Input,
  LABEL,
  LINK,
  Meter,
  Panel,
  RadioRow,
  Segmented,
  Textarea,
} from "@/components/ui";
import { useRevealFocus } from "@/hooks/use-reveal-focus";
import { CUSTOM_ID } from "@/lib/oa/custom";
import { canReveal, MIN_JUSTIFICATION, scopeDiff, scopeTotals } from "@/lib/oa/score";
import {
  type Attempt,
  type Brief,
  type Decision,
  type DecisionAnswer,
  type ScopeChoice,
  TIERS,
} from "@/lib/oa/types";
import { cx } from "@/lib/utils/cx";
import { plural } from "@/lib/utils/text";
import { Locked, RevealedMark } from "./parts";

export type StageProps = {
  brief: Brief;
  attempt: Attempt;
  update: (patch: Partial<Attempt>) => void;
};

const MIN_LINES = 3;
/**
 * Count the lines of a text that have more than a couple of characters.
 * @param s - the text
 * @returns the number of real lines
 */
const lines = (s: string) => s.split("\n").filter((l) => l.trim().length > 2).length;
/**
 * Format a number of hours.
 * @param n - hours
 * @returns the number rounded to two places with "h"
 */
const hours = (n: number) => `${+n.toFixed(2)} h`;
// A reveal region: focusable so it can take focus when it opens, without a ring on mouse use.
const REGION = "animate-enter";

/**
 * Renders the brief step: the brief's sections, constraints, deliverables, evaluation and AI
 * policy.
 * @param props - the stage props
 */
export const BriefStage = ({ brief }: StageProps) => {
  const custom = brief.id === CUSTOM_ID;
  return (
    <div className="space-y-g5">
      <div
        className={cx("grid items-start gap-g5", !custom && "lg:grid-cols-[minmax(0,1fr)_21rem]")}
      >
        <Panel title="the brief">
          <div className="max-w-prose space-y-g5 leading-relaxed">
            {brief.sections.map((s) => (
              <section key={s.heading}>
                <h3 className="font-semibold">{s.heading}</h3>
                {s.body && <p className="mt-g2 whitespace-pre-wrap break-words">{s.body}</p>}
                {s.items && <DotList className="mt-g2" items={s.items} />}
              </section>
            ))}
            {brief.links?.map((l) => (
              <p key={l.href}>
                <a className={LINK} href={l.href} target="_blank" rel="noreferrer">
                  {l.label}
                  <span aria-hidden="true"> ↗</span>
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </p>
            ))}
          </div>
        </Panel>
        {!custom && (
          <div className="space-y-g5">
            <Panel title="constraints">
              <DotList items={[`time limit: ${brief.timeLabel}`, ...brief.stack]} />
            </Panel>
            <Panel title="deliverables">
              <DotList items={brief.deliverables} />
            </Panel>
            <Panel title="stated evaluation">
              <DotList items={brief.criteria} />
            </Panel>
            <Panel title="ai policy">
              <p>{brief.aiPolicy}</p>
            </Panel>
          </div>
        )}
      </div>
      <p className={HINT}>{brief.sourcePattern}</p>
    </div>
  );
};

/**
 * Renders the clarify step: the user's assumptions and what the brief leaves open.
 * @param props - the brief, the attempt and the update function
 */
export const ClarifyStage = ({ brief, attempt, update }: StageProps) => {
  const written = lines(attempt.assumptions);
  const open = attempt.assumptionsRevealed;
  const spotted = brief.ambiguities.filter((a) => attempt.spotted[a.id]).length;
  const region = useRevealFocus<HTMLDivElement>(open);
  return (
    <div className="max-w-3xl space-y-g5">
      <Panel title="your assumptions">
        <Field label="what the brief leaves open, one gap per line, with what you would assume or ask">
          <Textarea
            rows={10}
            value={attempt.assumptions}
            aria-describedby="oa-assumptions-count"
            onChange={(e) => update({ assumptions: e.target.value })}
            placeholder={
              "- the brief does not say whether ...\n  I would assume ... and state it in the README"
            }
          />
        </Field>
        <div className="mt-g3 flex flex-wrap items-center gap-x-g4 gap-y-g2">
          {!open && (
            <Button
              variant="primary"
              disabled={written < MIN_LINES}
              onClick={() => update({ assumptionsRevealed: true })}
            >
              reveal our list
            </Button>
          )}
          <p id="oa-assumptions-count" className="text-muted text-xs tabular-nums">
            {plural(written, "line")} written
            {!open &&
              ` · ${written < MIN_LINES ? `${MIN_LINES - written} more to unlock` : "ready to reveal"}`}
          </p>
        </div>
      </Panel>

      <Panel
        title="what we see left open"
        aside={
          open ? (
            <span className="tabular-nums" aria-live="polite">
              {spotted} of {brief.ambiguities.length} spotted
            </span>
          ) : undefined
        }
      >
        {open ? (
          <div ref={region} tabIndex={-1} className={REGION}>
            <RevealedMark>Tick the ones you had listed yourself.</RevealedMark>
            <ul className="mt-g4 divide-y divide-line">
              {brief.ambiguities.map((a) => (
                <li key={a.id} className="py-g4 first:pt-0 last:pb-0">
                  <Check
                    checked={!!attempt.spotted[a.id]}
                    onChange={(v) => update({ spotted: { ...attempt.spotted, [a.id]: v } })}
                  >
                    {a.question}
                  </Check>
                  <dl className="mt-g2 ml-g5 grid max-w-prose gap-x-g4 gap-y-g1 sm:grid-cols-[16ch_minmax(0,1fr)]">
                    <dt className={LABEL}>why it matters</dt>
                    <dd>{a.why}</dd>
                    <dt className={cx(LABEL, "mt-g2 sm:mt-0")}>strong candidate</dt>
                    <dd>{a.strong}</dd>
                  </dl>
                </li>
              ))}
            </ul>
            <p className={cx(HINT, "mt-g4 border-line border-t pt-g4")}>
              In a real assessment: ask the questions you can, early and in one message. For the
              rest, write the assumption in the README. An unstated assumption looks like a misread
              brief.
            </p>
          </div>
        ) : (
          <Locked>
            {plural(brief.ambiguities.length, "open question")}, each with why it matters and what a
            strong candidate does about it. Write at least {MIN_LINES} lines of your own first.
          </Locked>
        )}
      </Panel>
    </div>
  );
};

/**
 * Renders the scope step: what to build against the clock, with a budget.
 * @param props - the brief, the attempt and the update function
 */
export const ScopeStage = ({ brief, attempt, update }: StageProps) => {
  const isCustom = brief.id === CUSTOM_ID;
  const totals = scopeTotals(brief.scope, attempt.scope, brief.timeLimit);
  const setChoice = (id: string, patch: Partial<ScopeChoice>) =>
    update({
      scope: { ...attempt.scope, [id]: { ...(attempt.scope[id] ?? { why: "" }), ...patch } },
    });
  const unsorted = brief.scope.filter((s) => !attempt.scope[s.id]?.tier).length;
  const cutsNoWhy = brief.scope.filter(
    (s) => attempt.scope[s.id]?.tier === "cut" && !attempt.scope[s.id]?.why.trim(),
  ).length;
  const ready = brief.scope.length > 0 && unsorted === 0 && cutsNoWhy === 0;
  const diff = scopeDiff(brief.scope, attempt.scope);
  const revealed = attempt.scopeRevealed && !isCustom;
  const region = useRevealFocus<HTMLDivElement>(revealed);
  const setFeature = (id: string, patch: { feature?: string; hours?: number }) =>
    update({ customScope: attempt.customScope.map((f) => (f.id === id ? { ...f, ...patch } : f)) });
  const addFeature = () =>
    update({
      customScope: [...attempt.customScope, { id: crypto.randomUUID(), feature: "", hours: 1 }],
    });

  const budget = (
    <>
      <span className="text-sm">
        must {+totals.must.toFixed(2)} of {hours(totals.budget)}
      </span>
      <Badge tone={totals.over ? "bad" : "good"}>
        {totals.over ? `over by ${hours(totals.over)}` : "fits"}
      </Badge>
    </>
  );
  const meter = (cls: string) => (
    <Meter
      className={cls}
      value={Math.min(totals.must, totals.budget)}
      max={totals.budget || 1}
      tone={totals.over ? "bad" : "good"}
      label="Must hours against the budget"
    />
  );

  return (
    <div className="grid gap-g5 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="min-w-0 lg:pt-g3">
        <Panel title="scope against the clock" className="pb-0! sm:pb-0!">
          <div className="max-w-prose space-y-g2">
            {brief.scopeNote && <p>{brief.scopeNote}</p>}
            <p className="text-muted">
              Sort every feature into must, should or cut, with one line on why. Every cut needs a
              reason: that line goes in your README.
              {brief.timeLimit > 720 && " The budget assumes about 6 focused hours a day."}
            </p>
          </div>

          {brief.scope.length > 0 ? (
            <ul className="mt-g4 divide-y divide-line border-line border-t">
              {brief.scope.map((s, i) => {
                const choice = attempt.scope[s.id];
                const same = choice?.tier === s.tier;
                const name = s.feature || `feature ${i + 1}`;
                const needsWhy = choice?.tier === "cut" && !choice.why.trim();
                return (
                  <li key={s.id} className="space-y-g2 py-g4">
                    <div className="grid items-center gap-x-g4 gap-y-g2 sm:grid-cols-[minmax(0,1fr)_15rem]">
                      {isCustom ? (
                        <div className="flex items-center gap-g2">
                          <Input
                            aria-label={`Feature ${i + 1}`}
                            placeholder="feature the brief asks for"
                            value={s.feature}
                            onChange={(e) => setFeature(s.id, { feature: e.target.value })}
                          />
                          <label className="flex shrink-0 items-center gap-g1">
                            <Input
                              aria-label={`Hours for ${name}`}
                              type="number"
                              inputMode="decimal"
                              min={0}
                              step={0.25}
                              className="w-16! tabular-nums"
                              value={s.hours}
                              onChange={(e) =>
                                setFeature(s.id, {
                                  hours: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                            />
                            <span className="text-muted">h</span>
                          </label>
                        </div>
                      ) : (
                        <p className="min-w-0 break-words">
                          {s.feature}{" "}
                          <span className="whitespace-nowrap text-muted tabular-nums">
                            ~{hours(s.hours)}
                          </span>
                        </p>
                      )}
                      <Segmented
                        name={`tier-${s.id}`}
                        legend={`Tier for ${name}`}
                        options={TIERS}
                        value={choice?.tier}
                        onChange={(tier) => setChoice(s.id, { tier })}
                      />
                    </div>
                    <div className="flex gap-g2">
                      <Input
                        aria-label={`Why, for ${name}`}
                        aria-required={choice?.tier === "cut"}
                        aria-invalid={needsWhy || undefined}
                        className={cx(needsWhy && "border-warn!")}
                        placeholder={
                          choice?.tier === "cut" ? "why cut it (required)" : "one line: why"
                        }
                        value={choice?.why ?? ""}
                        onChange={(e) => setChoice(s.id, { why: e.target.value })}
                      />
                      {isCustom && (
                        <Button
                          variant="ghost"
                          className="shrink-0"
                          aria-label={`Remove ${name}`}
                          onClick={() =>
                            update({
                              customScope: attempt.customScope.filter((f) => f.id !== s.id),
                            })
                          }
                        >
                          <span aria-hidden="true">✕</span>
                        </Button>
                      )}
                    </div>
                    {revealed && (
                      <p className="grid grid-cols-[9ch_minmax(0,1fr)] gap-x-g3 pt-g1">
                        <span>
                          <Badge tone={same ? "good" : "warn"}>{same ? "same" : "differs"}</Badge>
                        </span>
                        <span className="max-w-prose">
                          our take: <span className="font-semibold">{s.tier}</span>
                          <span className="mt-0.5 block border-edge border-l pl-g2 text-muted text-xs">
                            {s.why}
                          </span>
                        </span>
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-g4 border-line border-t py-g4 text-muted">
              No features yet. Add the first one the brief asks for.
            </p>
          )}

          {isCustom && (
            <div className="border-line border-t py-g4">
              <Button onClick={addFeature}>add feature</Button>
            </div>
          )}

          {/* Small screens: pinned to the bottom of the screen while the list is longer than it. Large ones use the side panel. */}
          <div
            className="sticky bottom-0 z-[5] -mx-g4 flex flex-wrap items-center gap-x-g4 gap-y-g1 border-edge border-t bg-bg px-g4 py-g2 text-xs tabular-nums sm:-mx-g4 sm:px-g4 lg:hidden"
            role="status"
            aria-label="Scope totals"
          >
            {budget}
            {meter("hidden w-28! sm:block")}
            <span className="hidden text-muted min-[420px]:inline">
              should {hours(totals.should)}
            </span>
            <span className="hidden text-muted min-[480px]:inline">cut {hours(totals.cut)}</span>
            {unsorted > 0 && <span className="ml-auto text-muted">{unsorted} to sort</span>}
          </div>
          <div className="hidden h-1 lg:block" />
        </Panel>
      </div>

      <div className="min-w-0 space-y-g5 lg:sticky lg:top-14 lg:max-h-[calc(100vh-4.5rem)] lg:self-start lg:overflow-y-auto lg:pt-g3">
        <Panel title="budget" className="hidden lg:block">
          <div aria-live="polite">
            <p className="flex flex-wrap items-center justify-between gap-g2 tabular-nums">
              {budget}
            </p>
            {meter("mt-g2")}
            <dl className="mt-g4 grid grid-cols-[minmax(0,1fr)_auto] gap-x-g4 gap-y-g1 border-line border-t pt-g3 tabular-nums">
              <dt className="text-muted">should</dt>
              <dd className="text-right">{hours(totals.should)}</dd>
              <dt className="text-muted">cut</dt>
              <dd className="text-right">{hours(totals.cut)}</dd>
              <dt className="text-muted">not sorted yet</dt>
              <dd className="text-right">{plural(unsorted, "feature")}</dd>
            </dl>
          </div>
        </Panel>

        {isCustom ? (
          <p className={HINT}>
            List every feature the brief asks for, one per row, with your estimate. There is no
            reference answer for a pasted brief: the check is whether your musts fit the budget and
            every cut has a reason.
          </p>
        ) : (
          <Panel title="our take">
            {revealed ? (
              <div ref={region} tabIndex={-1} className={REGION}>
                <RevealedMark>Each row now shows our tier and the reason.</RevealedMark>
                {diff.length ? (
                  <>
                    <p className="mt-g3 max-w-prose">
                      {diff.length} of {brief.scope.length} differ, largest effort first. A
                      difference is not a mistake if your reason holds up. Could you defend each one
                      to a reviewer?
                    </p>
                    <ul className="mt-g4 space-y-g3 border-line border-t pt-g3 text-xs">
                      {diff.map((d) => (
                        <li key={d.item.id}>
                          <span className="text-muted">
                            you <span className="font-semibold text-fg">{d.yours}</span> · ours{" "}
                            <span className="font-semibold text-fg">{d.ours}</span>
                          </span>
                          <span className="block max-w-prose break-words">
                            {d.item.feature}{" "}
                            <span className="whitespace-nowrap text-muted tabular-nums">
                              ~{hours(d.item.hours)}
                            </span>
                          </span>
                          {attempt.scope[d.item.id]?.why.trim() && (
                            <span className="mt-0.5 block break-words border-edge border-l pl-g2 text-muted">
                              you: {attempt.scope[d.item.id].why}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="mt-g3">Your split matches ours on every item.</p>
                )}
                {totals.over > 0 && (
                  <p className="mt-g4 max-w-prose text-bad">
                    Your musts are {hours(totals.over)} over the budget. Something has to move to
                    should or cut before you start.
                  </p>
                )}
              </div>
            ) : (
              <>
                <Locked>
                  Our tier and reason for each of the {brief.scope.length} features, and where your
                  split differs. Sort every feature and give each cut a reason first.
                </Locked>
                <div className="mt-g3 flex flex-wrap items-center gap-x-g4 gap-y-g2">
                  <Button
                    variant="primary"
                    disabled={!ready}
                    onClick={() => update({ scopeRevealed: true })}
                  >
                    reveal our take
                  </Button>
                  <p className="text-muted text-xs" aria-live="polite">
                    {ready
                      ? "ready to reveal"
                      : unsorted
                        ? `${unsorted} left to sort`
                        : `${cutsNoWhy} ${cutsNoWhy === 1 ? "cut needs" : "cuts need"} a reason`}
                  </p>
                </div>
              </>
            )}
          </Panel>
        )}
      </div>
    </div>
  );
};

/**
 * Renders one decision with its options, the user's pick and a reveal of our take once committed.
 * @param props - the decision, its position, the answer and the change handler
 */
const DecisionCard = ({
  d,
  index,
  total,
  answer,
  onChange,
}: {
  d: Decision;
  index: number;
  total: number;
  answer: DecisionAnswer;
  onChange: (a: DecisionAnswer) => void;
}) => {
  const chars = answer.why.trim().length;
  const countId = `why-${d.id}-count`;
  const region = useRevealFocus<HTMLDivElement>(answer.revealed);
  return (
    <Panel
      title={`decision ${index + 1} of ${total}`}
      aside={answer.revealed ? "committed" : undefined}
    >
      <fieldset>
        <legend className="max-w-prose font-semibold">{d.question}</legend>
        <div className="mt-g3 space-y-g2">
          {d.options.map((o) => (
            <RadioRow
              key={o.id}
              name={`pick-${d.id}`}
              checked={answer.pick === o.id}
              disabled={answer.revealed}
              onChange={() => onChange({ ...answer, pick: o.id })}
            >
              {o.label}
            </RadioRow>
          ))}
        </div>
      </fieldset>

      <Field label="why this one, for this brief and this time limit?" className="mt-g4">
        <Textarea
          rows={4}
          value={answer.why}
          aria-describedby={countId}
          onChange={(e) => onChange({ ...answer, why: e.target.value })}
        />
      </Field>
      <div className="mt-g3 flex flex-wrap items-center gap-x-g4 gap-y-g2">
        {!answer.revealed && (
          <Button
            variant="primary"
            disabled={!canReveal(answer.pick, answer.why)}
            onClick={() => onChange({ ...answer, revealed: true })}
          >
            commit and reveal trade-offs
          </Button>
        )}
        <p id={countId} className="text-muted text-xs tabular-nums">
          {answer.revealed ? (
            "Your pick is locked. You can still edit the reasoning."
          ) : (
            <>
              {chars}/{MIN_JUSTIFICATION} characters
              {chars < MIN_JUSTIFICATION
                ? ` · ${MIN_JUSTIFICATION - chars} to go`
                : " · long enough"}
              {!answer.pick && " · pick an option"}
            </>
          )}
        </p>
      </div>

      {answer.revealed ? (
        <div ref={region} tabIndex={-1} className={cx(REGION, "mt-g4 border-line border-t pt-g4")}>
          <RevealedMark>
            No option is simply correct. Each fits some constraints and costs something.
          </RevealedMark>
          <div className="mt-g4 space-y-g4">
            {d.options.map((o) => {
              const mine = answer.pick === o.id;
              return (
                <section
                  key={o.id}
                  className={cx("border-l-2 pl-g3", mine ? "border-fg" : "border-line")}
                >
                  <h3 className="flex flex-wrap items-center gap-x-g2 gap-y-g1">
                    <span className={cx("min-w-0", mine && "font-semibold")}>{o.label}</span>
                    {mine && <Badge>your pick</Badge>}
                  </h3>
                  <dl className="mt-g2 grid max-w-prose gap-x-g4 gap-y-g1 sm:grid-cols-[10ch_minmax(0,1fr)]">
                    {(["when", "cost", "signals", "edge"] as const).map((k) => (
                      <div key={k} className="contents">
                        <dt className={cx(LABEL, "mt-g1 sm:mt-0")}>
                          {k === "when" ? "fits when" : k === "edge" ? "edge case" : k}
                        </dt>
                        <dd>{o[k]}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              );
            })}
          </div>
          <Field
            label="follow-up an interviewer would ask"
            className="mt-g4 border-line border-t pt-g4"
          >
            <span className="max-w-prose">{d.followUp}</span>
            <Textarea
              rows={4}
              value={answer.followUp}
              onChange={(e) => onChange({ ...answer, followUp: e.target.value })}
            />
          </Field>
        </div>
      ) : (
        <Locked className="mt-g4">
          Trade-offs for all {d.options.length} options, and the follow-up an interviewer would ask.
        </Locked>
      )}
    </Panel>
  );
};

const EMPTY: DecisionAnswer = { why: "", revealed: false, followUp: "" };

/**
 * Renders "3 of 8 committed" with a meter, shared by the decisions and explain steps.
 * @param props - done and total counts, the noun and a class name
 */
export const Tally = ({
  done,
  total,
  word,
  className,
}: {
  done: number;
  total: number;
  word: string;
  className?: string;
}) => {
  return (
    <div className={cx("flex items-center gap-g3", className)}>
      <p className="shrink-0 text-muted tabular-nums" aria-live="polite">
        {done} of {total} {word}
      </p>
      <Meter
        className="max-w-40"
        value={done}
        max={total || 1}
        tone={done === total ? "good" : "muted"}
        label={`${word} so far`}
      />
    </div>
  );
};

/**
 * Renders a column of cards with a tally. Wide screens get a pinned outline that links to each
 * card.
 * @param props - the title, noun, card ids with their done state and the cards
 */
export const Cards = ({
  title,
  word,
  items,
  children,
}: {
  title: string;
  word: string;
  items: { id: string; text: string; done: boolean }[];
  children: ReactNode;
}) => {
  const done = items.filter((i) => i.done).length;
  return (
    <div className="grid gap-g5 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="min-w-0 space-y-g5 lg:pt-g3">
        <Tally className="lg:hidden" done={done} total={items.length} word={word} />
        {children}
      </div>
      <div className="hidden lg:sticky lg:top-14 lg:block lg:max-h-[calc(100vh-4.5rem)] lg:self-start lg:overflow-y-auto lg:pt-g3">
        <Panel title={title}>
          <Tally done={done} total={items.length} word={word} />
          <ol className="mt-g4 space-y-g2 border-line border-t pt-g3 text-xs">
            {items.map((item, i) => (
              <li key={item.id} className="grid grid-cols-[2ch_minmax(0,1fr)] gap-x-g2">
                <span
                  className={cx("tabular-nums", item.done ? "text-good" : "text-muted")}
                  aria-hidden="true"
                >
                  {item.done ? "✓" : i + 1}
                </span>
                <a
                  className={cx("underline-offset-2 hover:underline", item.done && "text-muted")}
                  href={`#${item.id}`}
                >
                  {item.text}
                  {item.done && <span className="sr-only"> ({word})</span>}
                </a>
              </li>
            ))}
          </ol>
        </Panel>
      </div>
    </div>
  );
};

/**
 * Renders the decisions step: one card per decision the brief forces.
 * @param props - the brief, the attempt and the update function
 */
export const DecisionsStage = ({ brief, attempt, update }: StageProps) => {
  return (
    <Cards
      title="decisions"
      word="committed"
      items={brief.decisions.map((d) => ({
        id: `decision-${d.id}`,
        text: d.question,
        done: !!attempt.decisions[d.id]?.revealed,
      }))}
    >
      {brief.decisions.map((d, i) => (
        <div key={d.id} id={`decision-${d.id}`}>
          <DecisionCard
            d={d}
            index={i}
            total={brief.decisions.length}
            answer={attempt.decisions[d.id] ?? EMPTY}
            onChange={(a) => update({ decisions: { ...attempt.decisions, [d.id]: a } })}
          />
        </div>
      ))}
    </Cards>
  );
};
