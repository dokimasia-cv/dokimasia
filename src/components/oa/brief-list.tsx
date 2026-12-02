"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Panel } from "@/components/panel";
import { BRIEFS } from "@/lib/oa/briefs";
import { CUSTOM_ID } from "@/lib/oa/custom";
import { listAttempts } from "@/lib/oa/store";
import { LEVELS, TRACKS, type Attempt, type Level, type Track } from "@/lib/oa/types";
import { INPUT, LINK, scoreClass } from "./ui";

const TIMES = {
  any: { label: "any length", test: () => true },
  short: { label: "up to 2 h", test: (m: number) => m <= 120 },
  day: { label: "2 h to 1 day", test: (m: number) => m > 120 && m <= 1440 },
  multi: { label: "multi-day", test: (m: number) => m > 1440 },
} as const;
type TimeKey = keyof typeof TIMES;

export function BriefList() {
  const [track, setTrack] = useState<Track | "all">("all");
  const [level, setLevel] = useState<Level | "all">("all");
  const [time, setTime] = useState<TimeKey>("any");
  const [attempts, setAttempts] = useState<Attempt[]>([]);

  useEffect(() => {
    listAttempts().then(setAttempts).catch(() => {});
  }, []);

  const byBrief = useMemo(() => {
    const map = new Map<string, { count: number; best: number }>();
    for (const a of attempts) {
      const cur = map.get(a.briefId) ?? { count: 0, best: 0 };
      map.set(a.briefId, { count: cur.count + 1, best: Math.max(cur.best, a.readiness) });
    }
    return map;
  }, [attempts]);

  const tracks = TRACKS.filter((t) => BRIEFS.some((b) => b.track === t));
  const levels = LEVELS.filter((l) => BRIEFS.some((b) => b.level === l));
  // "any" level briefs match every level filter.
  const shown = BRIEFS.filter((b) => (track === "all" || b.track === track) && (level === "all" || b.level === level || b.level === "any") && TIMES[time].test(b.timeLimit));
  const custom = byBrief.get(CUSTOM_ID);

  return (
    <div className="mt-10 space-y-8">
      <Panel title="briefs">
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2">
            track
            <select className={INPUT} value={track} onChange={(e) => setTrack(e.target.value as Track | "all")}>
              <option value="all">all</option>
              {tracks.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            level
            <select className={INPUT} value={level} onChange={(e) => setLevel(e.target.value as Level | "all")}>
              <option value="all">all</option>
              {levels.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            time limit
            <select className={INPUT} value={time} onChange={(e) => setTime(e.target.value as TimeKey)}>
              {(Object.keys(TIMES) as TimeKey[]).map((k) => (
                <option key={k} value={k}>{TIMES[k].label}</option>
              ))}
            </select>
          </label>
          <span className="text-muted" aria-live="polite">{shown.length} of {BRIEFS.length}</span>
        </div>

        <ul className="mt-4 divide-y divide-line border-t border-line">
          {shown.map((b) => {
            const stat = byBrief.get(b.id);
            return (
              <li key={b.id} className="grid gap-x-6 gap-y-1 py-3 sm:grid-cols-[1fr_auto]">
                <div>
                  <Link className={LINK} href={`/oa/${b.id}/`}>{b.title}</Link>
                  <p className="mt-1 text-muted">{b.summary}</p>
                </div>
                <div className="text-xs text-muted sm:text-right">
                  <p>{b.track} · {b.level} · {b.timeLabel}</p>
                  <p>{b.decisions.length} decisions · {b.ambiguities.length} open questions</p>
                  {stat && (
                    <p>
                      {stat.count} {stat.count === 1 ? "attempt" : "attempts"} · best <span className={scoreClass(stat.best)}>{stat.best}</span>/100
                    </p>
                  )}
                </div>
              </li>
            );
          })}
          {!shown.length && <li className="py-3 text-muted">No brief matches these filters.</li>}
        </ul>
      </Panel>

      <Panel title="your own brief">
        <p>
          Got a take-home that is not listed? <Link className={LINK} href={`/oa/${CUSTOM_ID}/`}>Paste the assignment text</Link> and run the same steps on it: your assumptions, a scope table you fill in, and decisions picked from the topics the text mentions.
        </p>
        {custom && <p className="mt-2 text-xs text-muted">{custom.count} saved {custom.count === 1 ? "attempt" : "attempts"}.</p>}
        <p className="mt-2 text-xs text-muted">Pasted text and everything you write stay in this browser.</p>
      </Panel>

      <Panel title="how it works">
        <ol className="list-inside list-decimal space-y-1 text-muted">
          <li>Read the brief and write down what it leaves open, before seeing our list.</li>
          <li>Sort every feature into must, should or cut against the time limit.</li>
          <li>For each design decision, pick an option and justify it. Then see the trade-offs of all options and answer the follow-up.</li>
          <li>Build on your own, away from this page, with the timer or day plan.</li>
          <li>Review your submission against a weighted checklist and the common traps.</li>
          <li>Answer the questions you would get when asked to explain your code.</li>
        </ol>
      </Panel>
    </div>
  );
}
