/**
 * @file src/components/features/oa/brief-list.tsx
 * @desc The list of take-home briefs with the user's progress on each, the custom brief entry and
 *       past attempts.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { useEffect, useMemo, useState } from "react";
import { rate } from "@/components/features/grade/rate";
import {
  Alert,
  Badge,
  BUTTON,
  BUTTON_PRIMARY,
  Button,
  Field,
  HINT,
  Loading,
  Panel,
  Select,
  useToast,
} from "@/components/ui";
import { useT } from "@/i18n/client";
import { Link } from "@/i18n/navigation";
import { STAGES } from "@/lib/oa/attempt";
import { CUSTOM_ID } from "@/lib/oa/custom";
import { deleteAttempt, listAttempts } from "@/lib/oa/store";
import {
  type Attempt,
  type BriefCard,
  LEVELS,
  type Level,
  TRACKS,
  type Track,
} from "@/lib/oa/types";
import { STORAGE_ERROR, setCurrentAttempt } from "@/lib/oa/use-attempts";
import { cx } from "@/lib/utils/cx";
import { AttemptList } from "./attempts";

// Labels are under "list.times" in oa.json.
const TIMES = {
  any: () => true,
  short: (m: number) => m <= 120,
  day: (m: number) => m > 120 && m <= 1440,
  multi: (m: number) => m > 1440,
} as const;
type TimeKey = keyof typeof TIMES;

/**
 * Renders what the user has done on one brief: the best reviewed score, else how far the latest
 * attempt got.
 * @param props - the attempts for that brief
 */
const BriefStatus = ({ attempts }: { attempts: Attempt[] }) => {
  const tx = useT("oa", "list");
  const tc = useT("common");
  if (!attempts.length) return null;
  const reviewed = attempts.filter((a) => Object.values(a.rubric).some(Boolean));
  const best = Math.max(0, ...reviewed.map((a) => a.readiness));
  const latest = attempts[0];
  return (
    <>
      <span className="text-muted">{tx("count", { n: attempts.length })}</span>
      {reviewed.length ? (
        <Badge tone={rate("readiness", best).tone}>
          {tx("best", { best, word: tc(`rating.${rate("readiness", best).word}`) })}
        </Badge>
      ) : (
        <Badge>
          {tx("progress", {
            step: Math.min(latest.stage, STAGES.length - 1) + 1,
            total: STAGES.length,
          })}
        </Badge>
      )}
    </>
  );
};

/**
 * Renders the briefs, the form for a custom one and the past attempts.
 * @param props.briefs - the built-in briefs as cards
 */
export const BriefList = ({ briefs }: { briefs: BriefCard[] }) => {
  const tx = useT("oa", "list");
  const to = useT("oa");
  // Name an attempt by its custom title, its brief's title, or a placeholder when the brief is gone.
  const titleOf = (a: Attempt) =>
    a.custom?.title ?? briefs.find((b) => b.id === a.briefId)?.title ?? tx("removed");
  const toast = useToast();
  const [track, setTrack] = useState<Track | "all">("all");
  const [level, setLevel] = useState<Level | "all">("all");
  const [time, setTime] = useState<TimeKey>("any");
  const [attempts, setAttempts] = useState<Attempt[] | null>(null);
  const [error, setError] = useState<keyof typeof STORAGE_ERROR | null>(null);

  useEffect(() => {
    listAttempts().then(setAttempts, () => {
      setAttempts([]);
      setError("load");
    });
  }, []);

  const byBrief = useMemo(() => {
    const map = new Map<string, Attempt[]>();
    for (const a of attempts ?? []) map.set(a.briefId, [...(map.get(a.briefId) ?? []), a]);
    return map;
  }, [attempts]);

  const tracks = TRACKS.filter((t) => briefs.some((b) => b.track === t));
  const levels = LEVELS.filter((l) => l !== "any" && briefs.some((b) => b.level === l));
  // "any" level briefs match every level filter.
  const shown = briefs.filter(
    (b) =>
      (track === "all" || b.track === track) &&
      (level === "all" || b.level === level || b.level === "any") &&
      TIMES[time](b.timeLimit),
  );
  const filtered = track !== "all" || level !== "all" || time !== "any";
  const clear = () => {
    setTrack("all");
    setLevel("all");
    setTime("any");
  };
  const remove = (a: Attempt) => {
    deleteAttempt(a.id).then(
      () => {
        setAttempts((prev) => (prev ?? []).filter((x) => x.id !== a.id));
        toast(tx("deleted"));
      },
      () => setError("save"),
    );
  };

  return (
    <div className="space-y-g5">
      <Panel
        title={tx("briefs")}
        aside={
          <span className="tabular-nums" aria-live="polite">
            {tx("shownOfBriefs", { shown: shown.length, briefs: briefs.length })}
          </span>
        }
      >
        <div className="grid grid-cols-2 items-end gap-x-g3 gap-y-g2 sm:flex sm:flex-wrap">
          <Field label={tx("track")} className="sm:w-40">
            <Select value={track} onChange={(e) => setTrack(e.target.value as Track | "all")}>
              <option value="all">{tx("allTracks")}</option>
              {tracks.map((t) => (
                <option key={t} value={t}>
                  {to(`tracks.${t}`)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={tx("level")} className="sm:w-40">
            <Select value={level} onChange={(e) => setLevel(e.target.value as Level | "all")}>
              <option value="all">{tx("allLevels")}</option>
              {levels.map((l) => (
                <option key={l} value={l}>
                  {to(`levels.${l}`)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={tx("timeLimit")} className="sm:w-40">
            <Select value={time} onChange={(e) => setTime(e.target.value as TimeKey)}>
              {(Object.keys(TIMES) as TimeKey[]).map((k) => (
                <option key={k} value={k}>
                  {tx(`times.${k}`)}
                </option>
              ))}
            </Select>
          </Field>
          {filtered && (
            <Button variant="ghost" className="justify-self-start" onClick={clear}>
              {tx("clearFilters")}
            </Button>
          )}
        </div>

        <ul className="mt-g4 divide-y divide-line border-line border-t">
          {shown.map((b) => (
            <li
              key={b.id}
              className="relative -mx-g4 px-g4 py-g4 transition-colors duration-100 hover:bg-surface sm:-mx-g4 sm:px-g4"
            >
              <div className="grid gap-x-g5 gap-y-g2 md:grid-cols-[minmax(0,1fr)_auto]">
                <div className="min-w-0">
                  <h3>
                    <Link
                      className="font-semibold underline decoration-1 decoration-edge underline-offset-4 after:absolute after:inset-0 hover:decoration-fg"
                      href={`/oa/${b.id}/`}
                    >
                      {b.title}
                    </Link>
                  </h3>
                  <p className="mt-g1 max-w-prose text-muted">{b.summary}</p>
                </div>
                <div className="flex flex-wrap content-start items-center gap-g2 text-xs md:max-w-64 md:justify-end">
                  <Badge>{to(`tracks.${b.track}`)}</Badge>
                  <Badge>{to(`levels.${b.level}`)}</Badge>
                  <Badge className="whitespace-normal! max-w-full">{b.timeLabel}</Badge>
                  <span className="basis-full text-muted md:text-right">
                    {tx("decisionsDecisionsAmbiguitiesOpen", {
                      decisions: b.decisions,
                      ambiguities: b.ambiguities,
                    })}
                  </span>
                  <span className="flex basis-full flex-wrap items-center gap-g2 md:justify-end">
                    <BriefStatus attempts={byBrief.get(b.id) ?? []} />
                  </span>
                </div>
              </div>
            </li>
          ))}
          {!shown.length && (
            <li className="flex flex-wrap items-center gap-x-g4 gap-y-g2 py-g4 text-muted">
              {tx("noBriefMatchesThese")}
              <Button onClick={clear}>{tx("clearFilters")}</Button>
            </li>
          )}
        </ul>
      </Panel>

      <div className="grid gap-g5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Panel title={tx("yourOwnBrief")} className="self-start">
          <p className="max-w-prose">{tx("gotATakeHome")}</p>
          <div className="mt-g4 flex flex-wrap items-center gap-x-g4 gap-y-g2">
            <Link className={BUTTON_PRIMARY} href={`/oa/${CUSTOM_ID}/`}>
              {tx("pasteABrief")}
            </Link>
            <span className="flex flex-wrap items-center gap-g2 text-xs">
              <BriefStatus attempts={byBrief.get(CUSTOM_ID) ?? []} />
            </span>
          </div>
          <p className={cx(HINT, "mt-g3")}>{tx("pastedTextAndEverything")}</p>
        </Panel>

        <Panel
          title={tx("pastAttempts")}
          aside={
            attempts?.length ? <span className="tabular-nums">{attempts.length}</span> : undefined
          }
          className="self-start"
        >
          <Alert className="mb-g3">{error && tx.msg(STORAGE_ERROR[error])}</Alert>
          {attempts === null ? (
            <Loading>{tx("loadingSavedAttempts")}</Loading>
          ) : (
            <AttemptList
              items={attempts}
              title={titleOf}
              empty={error ? tx("nothing") : tx("none")}
              open={(a, label) => (
                <Link
                  className={BUTTON}
                  aria-label={label}
                  href={`/oa/${a.briefId}/`}
                  onClick={() => setCurrentAttempt(a.briefId, a.id)}
                >
                  {tx("open")}
                </Link>
              )}
              onDelete={remove}
            />
          )}
        </Panel>
      </div>
    </div>
  );
};
