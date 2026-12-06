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

const TIMES = {
  any: { label: "any length", test: () => true },
  short: { label: "up to 2 h", test: (m: number) => m <= 120 },
  day: { label: "2 h to 1 day", test: (m: number) => m > 120 && m <= 1440 },
  multi: { label: "multi-day", test: (m: number) => m > 1440 },
} as const;
type TimeKey = keyof typeof TIMES;

/**
 * Renders what the user has done on one brief: the best reviewed score, else how far the latest
 * attempt got.
 * @param props - the attempts for that brief
 */
const BriefStatus = ({ attempts }: { attempts: Attempt[] }) => {
  if (!attempts.length) return null;
  const reviewed = attempts.filter((a) => Object.values(a.rubric).some(Boolean));
  const best = Math.max(0, ...reviewed.map((a) => a.readiness));
  const latest = attempts[0];
  return (
    <>
      <span className="text-muted">
        {attempts.length} {attempts.length === 1 ? "attempt" : "attempts"}
      </span>
      {reviewed.length ? (
        <Badge tone={rate("readiness", best).tone}>
          best {best} · {rate("readiness", best).word}
        </Badge>
      ) : (
        <Badge>
          in progress · step {Math.min(latest.stage, STAGES.length - 1) + 1} of {STAGES.length}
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
  // Name an attempt by its custom title, its brief's title, or a placeholder when the brief is gone.
  const titleOf = (a: Attempt) =>
    a.custom?.title ?? briefs.find((b) => b.id === a.briefId)?.title ?? "Removed brief";
  const toast = useToast();
  const [track, setTrack] = useState<Track | "all">("all");
  const [level, setLevel] = useState<Level | "all">("all");
  const [time, setTime] = useState<TimeKey>("any");
  const [attempts, setAttempts] = useState<Attempt[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    listAttempts().then(setAttempts, () => {
      setAttempts([]);
      setError(STORAGE_ERROR.load);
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
      TIMES[time].test(b.timeLimit),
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
        toast("attempt deleted");
      },
      () => setError(STORAGE_ERROR.save),
    );
  };

  return (
    <div className="space-y-g5">
      <Panel
        title="briefs"
        aside={
          <span className="tabular-nums" aria-live="polite">
            {shown.length} of {briefs.length}
          </span>
        }
      >
        <div className="grid grid-cols-2 items-end gap-x-g3 gap-y-g2 sm:flex sm:flex-wrap">
          <Field label="track" className="sm:w-40">
            <Select value={track} onChange={(e) => setTrack(e.target.value as Track | "all")}>
              <option value="all">all tracks</option>
              {tracks.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="level" className="sm:w-40">
            <Select value={level} onChange={(e) => setLevel(e.target.value as Level | "all")}>
              <option value="all">all levels</option>
              {levels.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="time limit" className="sm:w-40">
            <Select value={time} onChange={(e) => setTime(e.target.value as TimeKey)}>
              {(Object.keys(TIMES) as TimeKey[]).map((k) => (
                <option key={k} value={k}>
                  {TIMES[k].label}
                </option>
              ))}
            </Select>
          </Field>
          {filtered && (
            <Button variant="ghost" className="justify-self-start" onClick={clear}>
              clear filters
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
                  <Badge>{b.track}</Badge>
                  <Badge>{b.level === "any" ? "any level" : b.level}</Badge>
                  <Badge className="whitespace-normal! max-w-full">{b.timeLabel}</Badge>
                  <span className="basis-full text-muted md:text-right">
                    {b.decisions} decisions · {b.ambiguities} open questions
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
              No brief matches these filters.
              <Button onClick={clear}>clear filters</Button>
            </li>
          )}
        </ul>
      </Panel>

      <div className="grid gap-g5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Panel title="your own brief" className="self-start">
          <p className="max-w-prose">
            Got a take-home that is not listed? Paste the assignment text and run the same steps on
            it: your assumptions, a scope table you fill in, and decisions picked from the topics
            the text mentions.
          </p>
          <div className="mt-g4 flex flex-wrap items-center gap-x-g4 gap-y-g2">
            <Link className={BUTTON_PRIMARY} href={`/oa/${CUSTOM_ID}/`}>
              paste a brief
            </Link>
            <span className="flex flex-wrap items-center gap-g2 text-xs">
              <BriefStatus attempts={byBrief.get(CUSTOM_ID) ?? []} />
            </span>
          </div>
          <p className={cx(HINT, "mt-g3")}>
            Pasted text and everything you write stay in this browser.
          </p>
        </Panel>

        <Panel
          title="past attempts"
          aside={
            attempts?.length ? <span className="tabular-nums">{attempts.length}</span> : undefined
          }
          className="self-start"
        >
          <Alert className="mb-g3">{error}</Alert>
          {attempts === null ? (
            <Loading>loading saved attempts</Loading>
          ) : (
            <AttemptList
              items={attempts}
              title={titleOf}
              empty={
                error
                  ? "Nothing to show."
                  : "No attempts yet. Pick a brief above, or paste your own, and your attempts are listed here."
              }
              open={(a, label) => (
                <Link
                  className={BUTTON}
                  aria-label={label}
                  href={`/oa/${a.briefId}/`}
                  onClick={() => setCurrentAttempt(a.briefId, a.id)}
                >
                  open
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
