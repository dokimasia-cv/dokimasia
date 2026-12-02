"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { applyFixes, previewFixes } from "@/lib/edit/fixes";
import type { Resume } from "@/lib/resume/types";

const BUTTON = "border border-line px-3 py-1 hover:border-fg focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-40";
const clip = (s: string) => (s.length > 90 ? `${s.slice(0, 90)}…` : s);

// Lists every mechanical fix that would change something, with before and after, and applies the ticked ones.
// Nothing here writes new content: the fixes only change form (dates, casing, punctuation, order, links).
export function FixPanel({ resume, onApply }: { resume: Resume; onApply: (next: Resume) => void }) {
  const [open, setOpen] = useState(false);
  const [off, setOff] = useState<ReadonlySet<string>>(new Set());
  const deferred = useDeferredValue(resume);
  const groups = useMemo(() => previewFixes(deferred), [deferred]);
  const total = groups.reduce((n, g) => n + g.changes.length, 0);
  const chosen = groups.filter((g) => !off.has(g.fix.id));

  return (
    <div>
      <button type="button" className={BUTTON} aria-expanded={open} disabled={!total} onClick={() => setOpen(!open)}>
        {total ? `fix safe issues (${total})` : "no safe fixes needed"}
      </button>
      {open && total > 0 && (
        <section aria-label="safe fixes" className="mt-2 space-y-3 border border-line p-3">
          <p className="text-xs text-muted">These change form only: dates, capitalisation, punctuation, order and links. No wording is added. Undo brings everything back.</p>
          {groups.map(({ fix, changes }) => (
            <div key={fix.id}>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={!off.has(fix.id)}
                  onChange={(e) => setOff((prev) => {
                    const next = new Set(prev);
                    if (e.target.checked) next.delete(fix.id);
                    else next.add(fix.id);
                    return next;
                  })}
                />
                <span>{fix.title} ({changes.length})</span>
              </label>
              <ul className="mt-1 space-y-1 pl-6 text-xs">
                {changes.slice(0, 5).map((c, i) => (
                  <li key={i} className="break-words">
                    <span className="text-muted">{c.path}: </span>
                    <del>{clip(c.before)}</del>
                    <span aria-hidden="true"> → </span>
                    <span className="sr-only"> becomes </span>
                    <ins className="no-underline">{c.after ? clip(c.after) : "(removed)"}</ins>
                  </li>
                ))}
                {changes.length > 5 && <li className="text-muted">and {changes.length - 5} more</li>}
              </ul>
            </div>
          ))}
          <div className="flex gap-2">
            <button
              type="button"
              className={BUTTON}
              disabled={!chosen.length}
              onClick={() => {
                onApply(applyFixes(resume, chosen.map((g) => g.fix.id)).resume);
                setOpen(false);
              }}
            >
              apply {chosen.reduce((n, g) => n + g.changes.length, 0)} changes
            </button>
            <button type="button" className={BUTTON} onClick={() => setOpen(false)}>cancel</button>
          </div>
        </section>
      )}
    </div>
  );
}
