/**
 * @file src/components/features/oa/stages-late.tsx
 * @desc The later take-home steps: build, review and explain, plus the decision log export.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { ScoreLine } from "@/components/features/grade/score-line";
import {
  Button,
  Check,
  DotList,
  Field,
  HINT,
  LABEL,
  Panel,
  Textarea,
  useToast,
} from "@/components/ui";
import { useRevealFocus } from "@/hooks/use-reveal-focus";
import { useT } from "@/i18n/client";
import { decisionLog } from "@/lib/oa/markdown";
import { gaps, readiness } from "@/lib/oa/score";
import { type ExplainAnswer, type ExplainQuestion, RUBRIC_GROUPS } from "@/lib/oa/types";
import { download, slug } from "@/lib/render/download";
import { cx } from "@/lib/utils/cx";
import type { StageProps } from "./parts";
import { Locked, RevealedMark } from "./parts";
import { RepoCheck } from "./repo-check";
import { Cards } from "./stages-decisions";
import { Planner } from "./timer";

/**
 * Save the decision log as Markdown and return the file name for the toast.
 * @param props - the brief and the attempt
 * @param tr - formats the log's headings in the page's language
 * @returns the name of the saved file
 */
export const exportLog = (
  { brief, attempt }: Pick<StageProps, "brief" | "attempt">,
  tr: Parameters<typeof decisionLog>[2],
): string => {
  const name = `${slug(brief.title)}_decision_log.md`;
  download(new Blob([decisionLog(brief, attempt, tr)], { type: "text/markdown" }), name);
  return name;
};

/**
 * Renders the button that exports the decision log.
 * @param props - the brief, the attempt and a class name
 */
const ExportButton = ({
  brief,
  attempt,
  className,
}: Pick<StageProps, "brief" | "attempt"> & { className?: string }) => {
  const tx = useT("oa", "late");
  const to = useT("oa");
  const tl = useT("oa", "log");
  const toast = useToast();
  return (
    <Button
      className={className}
      onClick={() => toast(to("saved", { file: exportLog({ brief, attempt }, tl.dynamic) }))}
    >
      {tx("exportDecisionLogMd")}
    </Button>
  );
};

/**
 * Renders the build step: the plan, the musts and the checks before sending.
 * @param props - the brief, the attempt and the update function
 */
export const BuildStage = ({ brief, attempt, update }: StageProps) => {
  const tx = useT("oa", "late");
  const to = useT("oa");
  const musts = brief.scope.filter((s) => attempt.scope[s.id]?.tier === "must");
  const shoulds = brief.scope.filter((s) => attempt.scope[s.id]?.tier === "should");
  const tick = (key: string, v: boolean) => update({ built: { ...attempt.built, [key]: v } });
  const row = (key: string, text: string) => (
    <li key={key}>
      <Check checked={!!attempt.built[key]} onChange={(v) => tick(key, v)}>
        {text}
      </Check>
    </li>
  );
  return (
    <div className="space-y-g5">
      <Panel title={tx("plan")}>
        <Planner
          phases={attempt.phases}
          timer={attempt.timer}
          limit={brief.timeLimit}
          onChange={(phases) => update({ phases })}
        />
      </Panel>
      <div className="grid gap-g5 md:grid-cols-2">
        <Panel title={tx("yourMusts")}>
          {musts.length ? (
            <ul className="space-y-g2">
              {musts.map((s) =>
                row(
                  `s:${s.id}`,
                  tx("row", {
                    feature: s.feature || tx("unnamed"),
                    hours: to("h", { n: s.hours }),
                  }),
                ),
              )}
            </ul>
          ) : (
            <p className="text-muted">{tx("nothingMarkedMustYet")}</p>
          )}
          {shoulds.length > 0 && (
            <>
              <h3 className={cx(LABEL, "mt-g4 border-line border-t pt-g4")}>
                {tx("shouldsOnlyAfterEvery")}
              </h3>
              <ul className="mt-g2 space-y-g2">
                {shoulds.map((s) =>
                  row(
                    `s:${s.id}`,
                    tx("row", {
                      feature: s.feature || tx("unnamed"),
                      hours: to("h", { n: s.hours }),
                    }),
                  ),
                )}
              </ul>
            </>
          )}
        </Panel>
        <Panel title={tx("beforeYouSend")}>
          <ul className="space-y-g2">
            {brief.deliverables.map((d, i) => row(`d:${i}`, d))}
            {row("x:assumptions", tx("x.assumptions"))}
            {row("x:fresh", tx("x.fresh"))}
            {row("x:secrets", tx("x.secrets"))}
          </ul>
          <ExportButton brief={brief} attempt={attempt} className="mt-g4" />
          <p className={cx(HINT, "mt-g2")}>{tx("yourAssumptionsScopeReasons")}</p>
        </Panel>
      </div>
      {brief.criteria.length > 0 && (
        <Panel title={tx("whatTheySaidThey")}>
          <DotList items={brief.criteria} className="max-w-prose" />
        </Panel>
      )}
    </div>
  );
};

/**
 * Renders the review step: what the reviewers judge, readiness, the self-review checklist and traps
 * on the brief.
 * @param props - the brief, the attempt and the update function
 */
export const ReviewStage = ({ brief, attempt, update }: StageProps) => {
  const tx = useT("oa", "late");
  const to = useT("oa");
  const score = readiness(brief.rubric, attempt.rubric);
  const open = gaps(brief.rubric, attempt.rubric);
  const total = brief.rubric.reduce((s, r) => s + r.weight, 0);
  const handled = brief.traps.filter((t) => attempt.traps[t.id]).length;
  return (
    <div className="grid gap-g5 lg:grid-cols-[21rem_minmax(0,1fr)]">
      <div className="lg:sticky lg:top-14 lg:max-h-[calc(100vh-4.5rem)] lg:self-start lg:overflow-y-auto lg:pt-g3">
        <Panel title={tx("readiness")}>
          <div aria-live="polite">
            <ScoreLine
              label="readiness"
              name={tx("readiness")}
              score={score}
              hint={tx("shareOfWeightTicked")}
            />
          </div>
          <p className={cx(HINT, "mt-g3")}>{tx("aSelfReviewThe")}</p>
          {open.length > 0 ? (
            <div className="mt-g4 border-line border-t pt-g4 text-xs">
              <h3 className="text-muted">{tx("biggestGaps")}</h3>
              <ul className="mt-g2 space-y-g2">
                {open.slice(0, 5).map((r) => (
                  <li key={r.id} className="grid grid-cols-[4ch_minmax(0,1fr)] gap-x-g2">
                    <span className="text-right text-bad tabular-nums">
                      −{Math.round((r.weight / total) * 100)}
                    </span>
                    <span className="break-words">{r.text}</span>
                  </li>
                ))}
              </ul>
              {open.length > 5 && (
                <p className="mt-g2 text-muted">{tx("more", { n: open.length - 5 })}</p>
              )}
            </div>
          ) : (
            <p className="mt-g4 border-line border-t pt-g4 text-muted text-xs">
              {tx("everyItemIsTicked")}
            </p>
          )}
          <ExportButton brief={brief} attempt={attempt} className="mt-g4" />
        </Panel>
      </div>

      <div className="min-w-0 space-y-g5 lg:pt-g3">
        <Panel title={tx("selfReviewChecklist")}>
          <div className="space-y-g4">
            {RUBRIC_GROUPS.map((g) => {
              const items = brief.rubric.filter((r) => r.group === g);
              if (!items.length) return null;
              const ticked = items.filter((r) => attempt.rubric[r.id]).length;
              return (
                <fieldset
                  key={g}
                  aria-labelledby={`rubric-${slug(g)}`}
                  className="min-w-0 border-line border-t pt-g4 first:border-t-0 first:pt-0"
                >
                  <div className="mb-g2 flex items-baseline justify-between gap-g3">
                    <h3 id={`rubric-${slug(g)}`} className="font-semibold">
                      {to(`rubricGroups.${g}`)}
                    </h3>
                    <span className="text-muted text-xs tabular-nums">
                      {ticked}/{items.length}
                    </span>
                  </div>
                  <ul className="space-y-g2">
                    {items.map((r) => (
                      <li key={r.id}>
                        <Check
                          checked={!!attempt.rubric[r.id]}
                          onChange={(v) => update({ rubric: { ...attempt.rubric, [r.id]: v } })}
                        >
                          {r.text}{" "}
                          <span className="whitespace-nowrap text-muted text-xs tabular-nums">
                            <span aria-hidden="true">×{r.weight}</span>
                            <span className="sr-only">
                              {tx("weightWeight", { weight: r.weight })}
                            </span>
                          </span>
                        </Check>
                      </li>
                    ))}
                  </ul>
                </fieldset>
              );
            })}
          </div>
        </Panel>

        <Panel
          title={tx("trapsOnThisBrief")}
          aside={
            <span className="tabular-nums" aria-live="polite">
              {tx("handledOfTrapsHandled", { handled: handled, traps: brief.traps.length })}
            </span>
          }
        >
          <p className="max-w-prose text-muted">{tx("commonWaysCandidatesLose")}</p>
          <ul className="mt-g3 space-y-g3">
            {brief.traps.map((t) => (
              <li key={t.id}>
                <Check
                  checked={!!attempt.traps[t.id]}
                  onChange={(v) => update({ traps: { ...attempt.traps, [t.id]: v } })}
                >
                  <span className="block max-w-prose">{t.text}</span>
                  <span className="mt-0.5 block max-w-prose border-edge border-l pl-g2 text-muted text-xs">
                    {t.fix}
                  </span>
                </Check>
              </li>
            ))}
          </ul>
        </Panel>

        <RepoCheck saved={attempt.repo} onSave={(repo) => update({ repo })} />
      </div>
    </div>
  );
};

const MIN_ANSWER = 40;
const BLANK: ExplainAnswer = { answer: "", revealed: false };

/**
 * Renders one follow-up question with a box for the answer and a reveal once it is committed.
 * @param props - the question, its position, the answer and the change function
 */
const ExplainCard = ({
  q,
  index,
  total,
  a,
  set,
}: {
  q: ExplainQuestion;
  index: number;
  total: number;
  a: ExplainAnswer;
  set: (patch: Partial<ExplainAnswer>) => void;
}) => {
  const tx = useT("oa", "late");
  const chars = a.answer.trim().length;
  const countId = `explain-${q.id}-count`;
  const region = useRevealFocus<HTMLDivElement>(a.revealed);
  return (
    <Panel
      title={tx("question", { n: index + 1, total })}
      aside={a.revealed ? tx("answered") : undefined}
    >
      <Field label={tx("yourAnswerAboutThe")}>
        <span className="max-w-prose font-semibold">{q.question}</span>
        <Textarea
          rows={5}
          value={a.answer}
          aria-describedby={a.revealed ? undefined : countId}
          onChange={(e) => set({ answer: e.target.value })}
        />
      </Field>
      {a.revealed ? (
        <div ref={region} tabIndex={-1} className="mt-g4 animate-enter border-line border-t pt-g4">
          <RevealedMark>{tx("aGoodAnswerCovers")}</RevealedMark>
          <p className="mt-g2 max-w-prose">{q.covers}</p>
        </div>
      ) : (
        <>
          <div className="mt-g3 flex flex-wrap items-center gap-x-g4 gap-y-g2">
            <Button
              variant="primary"
              disabled={chars < MIN_ANSWER}
              onClick={() => set({ revealed: true })}
            >
              {tx("showWhatAGood")}
            </Button>
            <p id={countId} className="text-muted text-xs tabular-nums">
              {tx("count", { chars, min: MIN_ANSWER })}
              {chars < MIN_ANSWER ? tx("toGo", { n: MIN_ANSWER - chars }) : tx("longEnough")}
            </p>
          </div>
          <Locked className="mt-g4">{tx("whatAGoodAnswer")}</Locked>
        </>
      )}
    </Panel>
  );
};

/**
 * Renders the explain step: the follow-up questions a reviewer may ask about the submission.
 * @param props - the brief, the attempt and the update function
 */
export const ExplainStage = ({ brief, attempt, update }: StageProps) => {
  const tx = useT("oa", "late");
  return (
    <Cards
      title={tx("questions")}
      word={tx("answered")}
      items={brief.explain.map((q) => ({
        id: `explain-${q.id}`,
        text: q.question,
        done: !!attempt.explain[q.id]?.revealed,
      }))}
    >
      {brief.explain.map((q, i) => {
        const a = attempt.explain[q.id] ?? BLANK;
        return (
          <div key={q.id} id={`explain-${q.id}`}>
            <ExplainCard
              q={q}
              index={i}
              total={brief.explain.length}
              a={a}
              set={(patch) =>
                update({ explain: { ...attempt.explain, [q.id]: { ...a, ...patch } } })
              }
            />
          </div>
        );
      })}
    </Cards>
  );
};
