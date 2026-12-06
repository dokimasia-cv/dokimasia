/**
 * @file src/components/features/oa/stages-decisions.tsx
 * @desc The decisions step: one card per design decision, the user's pick and reason, and our take
 *       once they commit.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import type { ReactNode } from "react";
import { Badge, Button, Field, LABEL, Meter, Panel, RadioRow, Textarea } from "@/components/ui";
import { useRevealFocus } from "@/hooks/use-reveal-focus";
import { canReveal, MIN_JUSTIFICATION } from "@/lib/oa/score";
import type { Decision, DecisionAnswer } from "@/lib/oa/types";
import { cx } from "@/lib/utils/cx";
import { Locked, REGION, RevealedMark, type StageProps } from "./parts";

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
