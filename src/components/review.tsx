"use client";

import { useEffect, useRef, useState } from "react";
import type { GradeResult } from "@/lib/grade";
import { PROXY } from "@/lib/portfolio/fetch";
import type { Resume } from "@/lib/resume/types";
import { applyRewrite } from "@/lib/review/apply";
import type { ReviewResult } from "@/lib/review/types";
import { Panel } from "./panel";

const SITEKEY = process.env.NEXT_PUBLIC_TURNSTILE_SITEKEY ?? "";
const BUTTON = "border border-edge px-3 py-1 hover:border-fg disabled:opacity-40";
const SMALL = "border border-edge px-2 text-xs hover:border-fg disabled:opacity-40";
const SCORES = ["ats", "professionalism", "personality", "hirability", "larp"] as const;

type Turnstile = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

function loadTurnstile(): Promise<Turnstile> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("Turnstile did not load")));
    s.onerror = () => reject(new Error("Could not load the verification widget"));
    document.head.appendChild(s);
  });
}

export function Review({ resume, result, onChange }: { resume: Resume; result: GradeResult; onChange: (r: Resume) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [review, setReview] = useState<ReviewResult | null>(null);
  const [applied, setApplied] = useState<Set<number>>(new Set());

  const configured = !!PROXY && !!SITEKEY;

  useEffect(() => {
    if (!configured) return;
    let live = true;
    loadTurnstile()
      .then((t) => {
        if (!live || !box.current || widget.current) return;
        widget.current = t.render(box.current, {
          sitekey: SITEKEY,
          theme: "auto",
          callback: (tok: string) => setToken(tok),
          "expired-callback": () => setToken(""),
        });
      })
      .catch((e) => live && setError(e.message));
    return () => {
      live = false;
      if (widget.current) window.turnstile?.remove(widget.current);
      widget.current = null;
    };
  }, [configured]);

  if (!configured) {
    return (
      <Panel title="ai review">
        <p className="text-muted">AI review is not set up on this copy of OfferReady. It needs your own Cloudflare Worker: see worker/README.md in the repo.</p>
      </Panel>
    );
  }

  async function send() {
    setBusy(true);
    setError("");
    try {
      const findings = SCORES.flatMap((score) => (result[score]?.findings ?? []).filter((f) => f.delta !== 0).map((f) => ({ score, message: f.message, evidence: f.evidence })));
      const res = await fetch(`${PROXY}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, resume, findings }),
      });
      const body = await res.json();
      if (!res.ok || body.error) throw new Error(body.error ?? `review failed (${res.status})`);
      setReview(body);
      setApplied(new Set());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
      setToken("");
      if (widget.current) window.turnstile?.reset(widget.current);
    }
  }

  function apply(i: number, original: string, rewrite: string) {
    const { resume: next, hits } = applyRewrite(resume, original, rewrite);
    if (!hits) {
      setError("Could not find that text any more. It may have been edited.");
      return;
    }
    onChange(next);
    setApplied(new Set(applied).add(i));
  }

  return (
    <div className="space-y-8">
      <Panel title="ai review">
        <p>One pass by an AI model over your resume: rewrites for weak bullets, questions that would let you add numbers, things to cut, and a headline.</p>
        <div className="mt-3 border border-warn p-3 text-xs">
          <p className="text-warn">This is the one feature where resume text leaves your browser.</p>
          <p className="mt-1">
            Sent to our Cloudflare Worker and Cloudflare Workers AI: your headline, work and projects (including their links), schools and degrees, skills,
            awards, and this page&apos;s grading findings. <b>Not sent:</b> your name, email, phone, location, website or profiles. We do not store it. Limit: 5
            reviews a day.
          </p>
        </div>
        <div ref={box} className="mt-3 min-h-[65px]" />
        <button type="button" className={`${BUTTON} mt-2`} disabled={!token || busy} onClick={send}>
          {busy ? "reviewing… (up to a minute)" : "send for review"}
        </button>
        {error && <p role="alert" className="mt-3 text-bad">{error}</p>}
      </Panel>

      {review && (
        <>
          {review.headline && (
            <Panel title="headline">
              <p className="text-base">{review.headline.suggestion}</p>
              <p className="mt-1 text-xs text-muted">{review.headline.why}</p>
              <button
                type="button"
                className={`${SMALL} mt-2`}
                disabled={resume.basics.label === review.headline.suggestion}
                onClick={() => onChange({ ...resume, basics: { ...resume.basics, label: review.headline!.suggestion } })}
              >
                {resume.basics.label === review.headline.suggestion ? "applied" : "use this headline"}
              </button>
            </Panel>
          )}
          <Panel title="bullet rewrites">
            {review.bullets.length ? (
              <ul className="space-y-4">
                {review.bullets.map((b, i) => (
                  <li key={i}>
                    <p className="text-muted line-through decoration-line">{b.original}</p>
                    <p className="mt-1">{b.rewrite}</p>
                    <p className="mt-1 text-xs text-muted">{b.why}</p>
                    <button type="button" className={`${SMALL} mt-1`} disabled={applied.has(i)} onClick={() => apply(i, b.original, b.rewrite)}>
                      {applied.has(i) ? "applied" : "apply"}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted">No rewrites survived our checks (we drop any that add numbers you did not write).</p>
            )}
          </Panel>
          {!!review.questions.length && (
            <Panel title="questions to answer">
              <ul className="list-disc space-y-1 pl-5">
                {review.questions.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            </Panel>
          )}
          {!!review.cuts.length && (
            <Panel title="consider cutting">
              <ul className="space-y-2">
                {review.cuts.map((c, i) => (
                  <li key={i}>
                    <p>{c.text}</p>
                    <p className="text-xs text-muted">{c.why}</p>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          <p className="text-xs text-muted">Model: {review.model}. AI suggestions can be wrong; check every change before you send your resume anywhere.</p>
        </>
      )}
    </div>
  );
}
