"use client";

import { useEffect, useRef } from "react";
import { bulletHints, WORDS_GOOD, WORDS_MAX, WORDS_MIN } from "@/lib/edit/hints";
import { swapOpener, VERB_GROUPS } from "@/lib/edit/verbs";
import { INPUT, Notes, SMALL } from "./fields";

// Shown from the live hints below each row, so the grader's copy of the same finding is not repeated.
const LOCAL = new Set(["bullet-length", "weak-opener", "gerund-opener", "passive", "first-person", "filler"]);
const MARKER = /^\s*(?:[•●▪◦‣∙·*–-]|\d+[.)])\s+/;

type Props = {
  label: string;
  /** Path of the list: "work[0].highlights". */
  path: string;
  value?: string[];
  /** True when the role is current, which allows present tense and -ing openers. */
  current?: boolean;
  onChange: (next: string[] | undefined) => void;
};

// One row per bullet. Enter adds a bullet, Backspace on an empty one removes it, Alt+Up/Down reorders,
// and pasting several lines makes several bullets. The data stays a plain string array.
export function Bullets({ label, path, value, current, onChange }: Props) {
  const list = value ?? [];
  const rows = useRef<(HTMLTextAreaElement | null)[]>([]);
  const focus = useRef<{ index: number; caret?: number } | null>(null);

  useEffect(() => {
    const want = focus.current;
    if (!want) return;
    focus.current = null;
    const el = rows.current[want.index];
    el?.focus();
    if (el && want.caret !== undefined) el.setSelectionRange(want.caret, want.caret);
  });

  const commit = (next: string[], at?: { index: number; caret?: number }) => {
    if (at) focus.current = at;
    onChange(next.length ? next : undefined);
  };
  const set = (i: number, text: string) => commit(list.map((x, j) => (j === i ? text : x)));
  const insert = (i: number, items: string[], at?: { index: number; caret?: number }) => commit([...list.slice(0, i), ...items, ...list.slice(i)], at);
  const remove = (i: number) => commit(list.filter((_, j) => j !== i), list.length > 1 ? { index: Math.max(0, i - 1) } : undefined);
  const move = (i: number, d: number) => {
    if (i + d < 0 || i + d >= list.length) return;
    const next = [...list];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    commit(next, { index: i + d });
  };

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>, i: number) {
    const el = e.currentTarget;
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      // Split at the caret: the text after it starts the new bullet.
      const [head, tail] = [list[i].slice(0, el.selectionStart), list[i].slice(el.selectionEnd)];
      commit([...list.slice(0, i), head, tail.trimStart(), ...list.slice(i + 1)], { index: i + 1, caret: 0 });
    } else if (e.key === "Backspace" && !list[i]) {
      e.preventDefault();
      remove(i);
    } else if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      move(i, e.key === "ArrowUp" ? -1 : 1);
    }
  }

  function onPaste(e: React.ClipboardEvent<HTMLTextAreaElement>, i: number) {
    const lines = e.clipboardData.getData("text").split(/\r?\n/).map((l) => l.replace(MARKER, "").trim()).filter(Boolean);
    if (lines.length < 2) return;
    e.preventDefault();
    const el = e.currentTarget;
    const [head, tail] = [list[i].slice(0, el.selectionStart), list[i].slice(el.selectionEnd)];
    const pasted = [head + lines[0], ...lines.slice(1)];
    pasted[pasted.length - 1] += tail;
    commit([...list.slice(0, i), ...pasted, ...list.slice(i + 1)], { index: i + pasted.length - 1 });
  }

  return (
    <div className="sm:col-span-2" role="group" aria-label={label}>
      <div className="flex items-center justify-between">
        <span className="text-muted">{label}</span>
        <button type="button" className={SMALL} onClick={() => insert(list.length, [""], { index: list.length })}>+ add bullet</button>
      </div>
      <Notes path={path} />
      <ol className="mt-1 space-y-2">
        {list.map((text, i) => {
          const h = bulletHints(text, { current });
          const n = i + 1;
          return (
            <li key={i}>
              <div className="flex items-start gap-1">
                <textarea
                  ref={(el) => { rows.current[i] = el; }}
                  aria-label={`${label} ${n}`}
                  className={`${INPUT} mt-0 resize-none`}
                  style={{ fieldSizing: "content" } as React.CSSProperties}
                  rows={Math.max(1, Math.ceil(text.length / 70))}
                  value={text}
                  onChange={(e) => set(i, e.target.value.replace(/\n/g, " "))}
                  onKeyDown={(e) => onKeyDown(e, i)}
                  onPaste={(e) => onPaste(e, i)}
                />
                <button type="button" className={`${SMALL} py-1.5`} disabled={i === 0} onClick={() => move(i, -1)} aria-label={`move bullet ${n} up`}>↑</button>
                <button type="button" className={`${SMALL} py-1.5`} disabled={i === list.length - 1} onClick={() => move(i, 1)} aria-label={`move bullet ${n} down`}>↓</button>
                <button type="button" className={`${SMALL} py-1.5`} onClick={() => remove(i)} aria-label={`remove bullet ${n}`}>✕</button>
              </div>
              {text.trim() && (
                <div className="mt-0.5 text-xs text-muted">
                  <span className="tabular-nums">{h.words} {h.words === 1 ? "word" : "words"}</span>
                  {h.words > WORDS_GOOD && h.words <= WORDS_MAX && <span> (over {WORDS_GOOD} runs past two lines)</span>}
                  <span> · number: {h.metric ? "yes" : "no"}</span>
                  <span> · starts with: {h.verb || "?"}{h.strong ? " (action verb)" : ""}</span>
                  {h.problems.map((p) => (
                    <span key={p} className="block text-warn"><span aria-hidden="true">! </span><span className="sr-only">issue: </span>{p}</span>
                  ))}
                  {h.weak && (
                    <details className="mt-0.5">
                      <summary className="cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">swap the opener for a verb</summary>
                      <div className="mt-1 space-y-1">
                        {VERB_GROUPS.map((g) => (
                          <div key={g.intent} className="flex flex-wrap items-center gap-1">
                            <span className="w-24 shrink-0">{g.intent}</span>
                            {g.verbs.map((v) => (
                              <button key={v} type="button" className={SMALL} onClick={() => commit(list.map((x, j) => (j === i ? swapOpener(x, v) : x)), { index: i })}>{v.toLowerCase()}</button>
                            ))}
                          </div>
                        ))}
                        <p>Only the opener changes. Reword the rest so it reads right.</p>
                      </div>
                    </details>
                  )}
                  {!h.metric && h.words >= WORDS_MIN && <span className="block">no number yet. try: accomplished X, measured by Y, by doing Z.</span>}
                  {h.metric && !h.method && <span className="block">has a number. say how: by doing what, or using what.</span>}
                </div>
              )}
              <Notes path={`${path}[${i}]`} skip={LOCAL} />
            </li>
          );
        })}
      </ol>
    </div>
  );
}
