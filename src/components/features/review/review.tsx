/**
 * @file src/components/features/review/review.tsx
 * @desc The AI review tab: asks the Worker for a review of the resume behind a Turnstile check and
 *       shows what comes back.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { Alert, Button, Empty, HINT, Panel } from "@/components/ui";
import type { GradeResult } from "@/lib/grade";
import { PROXY } from "@/lib/portfolio/fetch";
import type { Resume } from "@/lib/resume/types";
import { applyRewrite } from "@/lib/review/apply";
import { findingsForReview, parseReview, trimForReview } from "@/lib/review/parse";
import type { ReviewResult } from "@/lib/review/types";
import { keyed } from "@/lib/utils/keys";

const SITEKEY = process.env.NEXT_PUBLIC_TURNSTILE_SITEKEY ?? "";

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

/**
 * Load the Turnstile script once.
 * @returns a promise of the Turnstile API
 */
const loadTurnstile = (): Promise<Turnstile> => {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = () =>
      window.turnstile ? resolve(window.turnstile) : reject(new Error("Turnstile did not load"));
    s.onerror = () => reject(new Error("Could not load the verification widget"));
    document.head.appendChild(s);
  });
};

/**
 * Renders the AI review: the Turnstile box and request button, then the headline, bullet rewrites,
 * questions and cuts.
 * @param props - the resume, its grade and the change handler
 */
export const Review = ({
  resume,
  result,
  onChange,
}: {
  resume: Resume;
  result: GradeResult;
  onChange: (r: Resume) => void;
}) => {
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
          action: "review",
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
        <Empty className="max-w-prose">
          AI review is not set up on this copy of Dokimasia. It needs your own Cloudflare Worker:
          see worker/README.md in the repo.
        </Empty>
      </Panel>
    );
  }

  const send = async () => {
    setBusy(true);
    setError("");
    try {
      // Evidence that quotes contact details is left out.
      const findings = findingsForReview(result, resume);
      const res = await fetch(`${PROXY}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal: AbortSignal.timeout(90_000),
        // Contact details are stripped here, before anything leaves the browser.
        body: JSON.stringify({ token, resume: trimForReview(resume), findings }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body || body.error)
        throw new Error(
          typeof body?.error === "string"
            ? body.error.slice(0, 200)
            : `review failed (${res.status})`,
        );
      setReview(parseReview(body));
      setApplied(new Set());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
      setToken("");
      if (widget.current) window.turnstile?.reset(widget.current);
    }
  };

  const apply = (i: number, original: string, rewrite: string) => {
    const { resume: next, hits } = applyRewrite(resume, original, rewrite);
    if (!hits) {
      setError("Could not find that text any more. It may have been edited.");
      return;
    }
    onChange(next);
    setApplied(new Set(applied).add(i));
  };

  return (
    <div className="space-y-g5">
      <Panel title="ai review">
        <p className="max-w-prose">
          One pass by an AI model over your resume: rewrites for weak bullets, questions that would
          let you add numbers, things to cut, and a headline.
        </p>
        <div className="mt-g4 max-w-prose border border-warn p-g3 text-xs leading-relaxed">
          <p className="text-warn">
            <span aria-hidden="true">[!] </span>This is the one feature where resume text leaves
            your browser.
          </p>
          <p className="mt-g2">
            Sent to our Cloudflare Worker and Cloudflare Workers AI: your headline, work and
            projects (including their links), schools and degrees, skills, awards, and this
            page&apos;s grading findings. <b>Not sent:</b> your name, email, phone, location,
            website or profiles. We do not store it. Limit: 5 reviews a day.
          </p>
        </div>
        <div ref={box} className="mt-g4 min-h-[65px]" />
        <Button variant="primary" className="mt-g2" disabled={!token} busy={busy} onClick={send}>
          {busy ? "reviewing (up to a minute)" : "send for review"}
        </Button>
        {!token && !busy && !error && (
          <p className={`${HINT} mt-g2`}>Waiting for the verification check above.</p>
        )}
        <Alert className="mt-g3">{error}</Alert>
      </Panel>

      {review && (
        <div className="animate-enter space-y-g5">
          {review.headline && (
            <Panel title="headline">
              <p className="max-w-prose text-base">{review.headline.suggestion}</p>
              <p className={`${HINT} mt-g1`}>{review.headline.why}</p>
              <Button
                variant="small"
                className="mt-g3"
                disabled={resume.basics.label === review.headline.suggestion}
                onClick={() =>
                  onChange({
                    ...resume,
                    basics: {
                      ...resume.basics,
                      label: review.headline?.suggestion ?? resume.basics.label,
                    },
                  })
                }
              >
                {resume.basics.label === review.headline.suggestion
                  ? "applied ✓"
                  : "use this headline"}
              </Button>
            </Panel>
          )}
          <Panel
            title="bullet rewrites"
            aside={<span className="tabular-nums">{review.bullets.length}</span>}
          >
            {review.bullets.length ? (
              <ul className="divide-y divide-line">
                {keyed(review.bullets, (b) => b.original).map(({ key, item: b, index: i }) => (
                  <li key={key} className="max-w-prose py-g4 first:pt-0 last:pb-0">
                    <p className="grid grid-cols-[2ch_minmax(0,1fr)] text-muted">
                      <span aria-hidden="true">−</span>
                      <span className="line-through decoration-edge">
                        <span className="sr-only">Before: </span>
                        {b.original}
                      </span>
                    </p>
                    <p className="mt-g1 grid grid-cols-[2ch_minmax(0,1fr)]">
                      <span aria-hidden="true" className="text-good">
                        +
                      </span>
                      <span>
                        <span className="sr-only">After: </span>
                        {b.rewrite}
                      </span>
                    </p>
                    <p className="mt-g2 pl-[2ch] text-muted text-xs">{b.why}</p>
                    <Button
                      variant="small"
                      className="mt-g2 ml-[2ch]"
                      disabled={applied.has(i)}
                      onClick={() => apply(i, b.original, b.rewrite)}
                    >
                      {applied.has(i) ? "applied ✓" : "apply"}
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>
                No rewrites survived our checks (we drop any that add numbers you did not write).
              </Empty>
            )}
          </Panel>
          {!!review.questions.length && (
            <Panel title="questions to answer">
              <ul className="max-w-prose list-['?_'] space-y-g2 pl-[2ch] marker:text-muted">
                {keyed(review.questions, (q) => q).map(({ key, item: q }) => (
                  <li key={key}>{q}</li>
                ))}
              </ul>
            </Panel>
          )}
          {!!review.cuts.length && (
            <Panel title="consider cutting">
              <ul className="max-w-prose space-y-g3">
                {keyed(review.cuts, (c) => c.text).map(({ key, item: c }) => (
                  <li key={key}>
                    <p>{c.text}</p>
                    <p className="text-muted text-xs">{c.why}</p>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          <p className={HINT}>
            Model: {review.model}. AI suggestions can be wrong; check every change before you send
            your resume anywhere.
          </p>
        </div>
      )}
    </div>
  );
};
