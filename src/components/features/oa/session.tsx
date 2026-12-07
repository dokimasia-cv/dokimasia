/**
 * @file src/components/features/oa/session.tsx
 * @desc One take-home session: the step tabs and the current step, or the paste form for a custom
 *       brief.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Field,
  HINT,
  Input,
  LABEL,
  LINK,
  Loading,
  Panel,
  Select,
  Skeleton,
  type TabItem,
  TabPanel,
  Tabs,
  Textarea,
  useToast,
} from "@/components/ui";
import { useT } from "@/i18n/client";
import { Link } from "@/i18n/navigation";
import { newAttempt, STAGES, type Stage, touch } from "@/lib/oa/attempt";
import { buildCustomBrief, CUSTOM_ID, detectMinutes, detectTopics } from "@/lib/oa/custom";
import { MIN_JUSTIFICATION } from "@/lib/oa/score";
import type { PoolText } from "@/lib/oa/text";
import type { Attempt, Brief } from "@/lib/oa/types";
import { STORAGE_ERROR, useAttempts } from "@/lib/oa/use-attempts";
import { cx } from "@/lib/utils/cx";
import { AttemptList } from "./attempts";
import type { StageProps } from "./parts";
import { StepHead } from "./parts";
import { BriefStage, ClarifyStage } from "./stages";
import { DecisionsStage } from "./stages-decisions";
import { BuildStage, ExplainStage, exportLog, ReviewStage } from "./stages-late";
import { ScopeStage } from "./stages-scope";
import { Timer } from "./timer";

const VIEW: Record<Stage, (p: StageProps) => React.ReactNode> = {
  brief: BriefStage,
  clarify: ClarifyStage,
  scope: ScopeStage,
  decisions: DecisionsStage,
  build: BuildStage,
  review: ReviewStage,
  explain: ExplainStage,
};
const UNITS = { minutes: 1, hours: 60, days: 1440 } as const;
type Unit = keyof typeof UNITS;
const MIN_PASTE = 80;

/**
 * Tell whether a step's own work is finished, for the tick in the step tabs.
 * @param s - the step
 * @param brief - the brief
 * @param a - the attempt
 * @returns true when the step is done
 */
const stageDone = (s: Stage, brief: Brief, a: Attempt): boolean => {
  if (s === "clarify") return a.assumptionsRevealed;
  if (s === "scope")
    return brief.id === CUSTOM_ID
      ? brief.scope.length > 0 && brief.scope.every((x) => a.scope[x.id]?.tier)
      : a.scopeRevealed;
  if (s === "decisions")
    return brief.decisions.length > 0 && brief.decisions.every((d) => a.decisions[d.id]?.revealed);
  if (s === "explain")
    return brief.explain.length > 0 && brief.explain.every((q) => a.explain[q.id]?.revealed);
  return false;
};

/**
 * Renders the form that turns a pasted brief (title, text, time limit and unit) into a custom one,
 * listing the topics found in it.
 * @param props - the start handler
 */
const PasteForm = ({
  onStart,
  topicNames,
}: {
  onStart: (custom: NonNullable<Attempt["custom"]>) => void;
  topicNames: Record<string, string>;
}) => {
  const tx = useT("oa", "session");
  const to = useT("oa");
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [amount, setAmount] = useState<string | null>(null);
  const [unit, setUnit] = useState<Unit | null>(null);
  const found = detectMinutes(text);
  // Until the user edits the limit, follow what the text says.
  const autoUnit: Unit = found
    ? found >= 1440
      ? "days"
      : found >= 60
        ? "hours"
        : "minutes"
    : "hours";
  const u = unit ?? autoUnit;
  const value = amount ?? String(found ? +(found / UNITS[autoUnit]).toFixed(1) : 3);
  const minutes = Math.round((Number(value) || 0) * UNITS[u]);
  const topics = detectTopics(text);
  const chars = text.trim().length;
  const ok = chars >= MIN_PASTE && minutes > 0;

  return (
    <div className="grid gap-g5 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <Panel title={tx("pasteYourBrief")}>
        <form
          className="space-y-g4"
          onSubmit={(e) => {
            e.preventDefault();
            if (ok) onStart({ title: title.trim() || tx("yourBrief"), text: text.trim(), minutes });
          }}
        >
          <Field label={tx("title")}>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={tx("eGInventoryDashboard")}
            />
          </Field>
          <Field label={tx("assignmentText")}>
            <Textarea
              rows={14}
              value={text}
              aria-describedby="oa-paste-count"
              onChange={(e) => setText(e.target.value)}
              placeholder={tx("pasteTheFullAssignment")}
            />
          </Field>
          <div className="flex flex-wrap items-end gap-g2">
            <Field label={tx("timeLimit")} className="w-24">
              <Input
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                className="tabular-nums"
                value={value}
                onChange={(e) => setAmount(e.target.value)}
              />
            </Field>
            <Field label={tx("unit")}>
              <Select value={u} onChange={(e) => setUnit(e.target.value as Unit)}>
                {(Object.keys(UNITS) as Unit[]).map((k) => (
                  <option key={k} value={k}>
                    {to(`units.${k}`)}
                  </option>
                ))}
              </Select>
            </Field>
            {found && amount === null && unit === null && (
              <p className="flex min-h-10 items-center text-muted text-xs sm:min-h-8">
                {tx("readFromTheText")}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-g4 gap-y-g2">
            <Button type="submit" variant="primary" disabled={!ok}>
              {tx("startPractice")}
            </Button>
            <p id="oa-paste-count" className="text-muted text-xs tabular-nums">
              {chars < MIN_PASTE
                ? tx("count", { chars, min: MIN_PASTE })
                : minutes > 0
                  ? tx("ready", { chars })
                  : tx("setATimeLimit")}
            </p>
          </div>
        </form>
      </Panel>
      <div className="space-y-g5">
        <Panel title={tx("topicsFound")}>
          <div aria-live="polite">
            {topics.length ? (
              <ul className="flex flex-wrap gap-g2">
                {topics.map((t) => (
                  <li key={t}>
                    <Badge>{topicNames[t]}</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted">{tx("noneYet")}</p>
            )}
          </div>
          <p className={cx(HINT, "mt-g3")}>{tx("everyPastedBriefGets")}</p>
        </Panel>
        <Panel title={tx("whatYouGet")}>
          <p className="text-muted">{tx("theSameSevenSteps")}</p>
          <p className={cx(HINT, "mt-g3")}>{tx("theTextIsStored")}</p>
        </Panel>
      </div>
    </div>
  );
};

/**
 * Renders a brief's session: step tabs, the active step, the timer and the attempts for this brief.
 * @param props - the brief id and, for a built-in brief, the brief itself (looked up on the server so the page ships only this one)
 */
export const Session = ({
  briefId,
  brief: base,
  pool,
}: {
  briefId: string;
  brief?: Brief;
  /** The shared pool's text, for building a pasted brief. */
  pool?: PoolText;
}) => {
  const tx = useT("oa", "session");
  const to = useT("oa");
  const tl = useT("oa", "log");
  const lib = useAttempts(briefId);
  const toast = useToast();
  const isCustom = briefId === CUSTOM_ID;
  const attempt = lib.current;
  const [showAttempts, setShowAttempts] = useState(false);
  const [pasting, setPasting] = useState(false);

  const custom = attempt?.custom;
  const customScope = attempt?.customScope;
  const brief = useMemo(
    () => (custom && pool ? buildCustomBrief(custom, customScope ?? [], pool) : base),
    [custom, customScope, base, pool],
  );

  const stage = Math.min(attempt?.stage ?? 0, STAGES.length - 1);
  const key = STAGES[stage];
  const attemptId = attempt?.id;
  // After a step change: bring the new step under the sticky bar, and move focus to it when asked.
  const moved = useRef<"scroll" | "focus" | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: key and attemptId are the triggers; the body reads the DOM, not them.
  useEffect(() => {
    const how = moved.current;
    moved.current = null;
    const panel = document.getElementById(`oa-panel-${key}`);
    if (!how || !panel) return;
    if (panel.getBoundingClientRect().top < 0) panel.scrollIntoView({ block: "start" });
    if (how === "focus") panel.focus({ preventScroll: true });
  }, [key, attemptId]);

  const title = brief?.title ?? (isCustom ? tx("yourOwn") : tx("unknown"));
  const header = (
    <div>
      <p className="text-xs">
        <Link className={LINK} href="/oa/">
          <span aria-hidden="true">← </span>
          {tx("allBriefs")}
        </Link>
      </p>
      <h1 className="mt-g3 max-w-[40ch] font-semibold text-lg tracking-tight sm:text-xl">
        {title}
      </h1>
      {brief && (
        <p className="mt-g2 flex flex-wrap gap-g2">
          {isCustom ? (
            <Badge>{tx("pastedBrief")}</Badge>
          ) : (
            <>
              <Badge>{to(`tracks.${brief.track}`)}</Badge>
              <Badge>{to(`levels.${brief.level}`)}</Badge>
            </>
          )}
          <Badge>{brief.timeLabel}</Badge>
        </p>
      )}
      {isCustom && !brief && (
        <p className="mt-g2 max-w-prose text-muted">{tx("runTheSameSeven")}</p>
      )}
    </div>
  );

  if (!isCustom && !base) {
    return (
      <>
        {header}
        <p className="mt-g5 text-muted">
          {tx("thisBriefDoesNot")}{" "}
          <Link className={LINK} href="/oa/">
            {tx("seeAllBriefs")}
          </Link>
          .
        </p>
      </>
    );
  }
  if (!lib.ready) {
    return (
      <div aria-busy="true">
        {header}
        <Loading className="mt-g5">{tx("loadingSavedAttempts")}</Loading>
        <Skeleton className="mt-g4 h-10" />
        <Skeleton className="mt-g4 h-40" />
      </div>
    );
  }

  const storage = <Alert className="mt-g4">{lib.error && to.msg(STORAGE_ERROR[lib.error])}</Alert>;
  const begin = (c?: Attempt["custom"]) => {
    lib.create(newAttempt(briefId, c?.minutes ?? base?.timeLimit ?? 180, to.msg, c));
    setPasting(false);
    setShowAttempts(false);
    moved.current = "focus";
    toast("attempt started");
  };
  const remove = (a: Attempt) => {
    lib.remove(a.id);
    toast("attempt deleted");
  };
  const openButton = (a: Attempt, label: string) => (
    <Button
      aria-label={label}
      onClick={() => {
        lib.select(a.id);
        setPasting(false);
        setShowAttempts(false);
        moved.current = "focus";
      }}
    >
      {tx("open")}
    </Button>
  );

  if (!attempt || !brief || pasting) {
    return (
      <>
        {header}
        {storage}
        <div className="mt-g5 space-y-g5">
          {isCustom ? (
            <PasteForm topicNames={pool?.topics ?? {}} onStart={begin} />
          ) : (
            base && (
              <Panel title={tx("start")} className="max-w-3xl">
                <p className="max-w-prose leading-relaxed">{base.summary}</p>
                <dl className="mt-g4 grid max-w-prose grid-cols-[minmax(0,14ch)_minmax(0,1fr)] gap-x-g4 gap-y-g1 border-line border-y py-g3">
                  <dt className="text-muted">{tx("timeLimit")}</dt>
                  <dd>{base.timeLabel}</dd>
                  <dt className="text-muted">{tx("openQuestions")}</dt>
                  <dd className="tabular-nums">{base.ambiguities.length}</dd>
                  <dt className="text-muted">{tx("scopeItems")}</dt>
                  <dd className="tabular-nums">{base.scope.length}</dd>
                  <dt className="text-muted">{tx("decisions")}</dt>
                  <dd className="tabular-nums">{base.decisions.length}</dd>
                </dl>
                <p className="mt-g4 max-w-prose text-muted">{tx("sevenStepsReadThe")}</p>
                <Button variant="primary" className="mt-g4" onClick={() => begin()}>
                  {tx("startNew", { again: lib.items.length ? "yes" : "no" })}
                </Button>
              </Panel>
            )
          )}
          {pasting && attempt && (
            <Button onClick={() => setPasting(false)}>{tx("backToTheOpen")}</Button>
          )}
          {lib.items.length > 0 && (
            <Panel
              title={tx("pastAttempts")}
              aside={<span className="tabular-nums">{lib.items.length}</span>}
              className="max-w-3xl"
            >
              <AttemptList
                items={lib.items}
                title={isCustom ? (a) => a.custom?.title ?? tx("yourBrief") : undefined}
                open={openButton}
                onDelete={remove}
              />
            </Panel>
          )}
        </div>
      </>
    );
  }

  const update = (patch: Partial<Attempt>) =>
    lib.save(touch({ ...attempt, ...patch }, brief), "timer" in patch || "stage" in patch);
  const View = VIEW[key];
  const go = (i: number, how: "scroll" | "focus") => {
    if (i === stage) return;
    moved.current = how;
    update({ stage: i });
  };
  const tabs: TabItem<Stage>[] = STAGES.map((s, i) => {
    const done = stageDone(s, brief, attempt);
    return {
      id: s,
      label: (
        <span className="inline-flex items-center gap-[1ch]">
          <span className="tabular-nums" aria-hidden={done}>
            {done ? "✓" : i + 1}
          </span>
          {done && <span className="sr-only">{i + 1}</span>}
          <span className={cx(s !== key && "sr-only lg:not-sr-only")}>{to(`stageNames.${s}`)}</span>
          {done && <span className="sr-only">{tx("done")}</span>}
        </span>
      ),
    };
  });

  return (
    <>
      {header}
      {storage}
      <div className="sticky top-0 z-10 -mx-g4 mt-g4 border-line border-b bg-bg px-g4 md:mx-0 md:flex md:items-center md:justify-between md:gap-g4 md:px-0">
        <Tabs
          idBase="oa"
          label={tx("steps")}
          tabs={tabs}
          value={key}
          onChange={(s) => go(STAGES.indexOf(s), "scroll")}
          className="-mx-g4 -mb-px min-w-0 border-line border-b px-g4 md:mx-0 md:border-b-0 md:px-0"
        />
        <Timer
          timer={attempt.timer}
          limit={brief.timeLimit}
          onChange={(timer) => update({ timer })}
          className="shrink-0 py-g1 md:py-0"
        />
      </div>

      <TabPanel
        key={attempt.id}
        idBase="oa"
        id={key}
        className="scroll-mt-28 pt-g5 outline-none md:scroll-mt-g7"
      >
        <StepHead n={stage + 1} total={STAGES.length} title={key}>
          {tx(`intro.${key}`, { min: MIN_JUSTIFICATION })}
        </StepHead>
        <View brief={brief} attempt={attempt} update={update} />
      </TabPanel>

      <div className="mt-g6 flex flex-wrap items-center gap-g2 border-line border-t pt-g4">
        <Button disabled={stage === 0} onClick={() => go(stage - 1, "focus")}>
          <span aria-hidden="true">←</span> {tx("back")}
        </Button>
        {stage < STAGES.length - 1 ? (
          <Button variant="primary" onClick={() => go(stage + 1, "focus")}>
            {tx("next", { stage: to(`stageNames.${STAGES[stage + 1]}`) })}{" "}
            <span aria-hidden="true">→</span>
          </Button>
        ) : (
          <Button
            variant="primary"
            onClick={() => toast(to("saved", { file: exportLog({ brief, attempt }, tl.dynamic) }))}
          >
            {tx("exportDecisionLogMd")}
          </Button>
        )}
        <span className="ml-auto flex flex-wrap gap-g2">
          <Button aria-expanded={showAttempts} onClick={() => setShowAttempts((v) => !v)}>
            {tx("attemptsItems", { items: lib.items.length })}
          </Button>
          <Button onClick={() => (isCustom ? setPasting(true) : begin())}>
            {tx("newAttempt")}
          </Button>
        </span>
      </div>
      {showAttempts && (
        <Panel title={tx("attempts")} className="mt-g5 max-w-3xl animate-enter">
          <AttemptList
            items={lib.items}
            currentId={attempt.id}
            title={isCustom ? (a) => a.custom?.title ?? tx("yourBrief") : undefined}
            open={openButton}
            onDelete={remove}
          />
        </Panel>
      )}
      <p className={cx(LABEL, "mt-g5 max-w-prose")}>
        {lib.error ? tx("notSavedSeeThe") : tx("savedInThisBrowser")} {tx("practiceToolDoNot")}
      </p>
    </>
  );
};
