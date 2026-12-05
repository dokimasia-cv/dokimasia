"use client";

import { useMemo, useState } from "react";
import { grade, type GradeOptions, type GradeResult } from "@/lib/grade";
import { compareGrades, lineDiff } from "@/lib/edit/diff";
import { toMarkdown } from "@/lib/render/markdown";
import type { SavedResume } from "@/lib/store/db";
import { Panel } from "./panel";
import { Field, HINT, Select, cx } from "./ui";

// Two saved resumes side by side: how each score moved, which findings came and
// went, and every line that changed.
export function Compare({ current, items, result, opts }: { current: SavedResume; items: SavedResume[]; result: GradeResult; opts: Omit<GradeOptions, "layout"> }) {
  const others = items.filter((r) => r.id !== current.id);
  const [otherId, setOtherId] = useState(others[0]?.id ?? "");
  const other = others.find((r) => r.id === otherId) ?? others[0];
  const [changedOnly, setChangedOnly] = useState(true);

  const view = useMemo(() => {
    if (!other) return null;
    // Graded with this resume's settings, so only the content differs.
    const before = grade(other.resume, opts);
    const lines = lineDiff(toMarkdown(other.resume).split("\n").filter((l) => l.trim()), toMarkdown(current.resume).split("\n").filter((l) => l.trim()));
    return { scores: compareGrades(before, result), lines };
  }, [other, current.resume, opts, result]);

  if (!other || !view) return <p className="text-muted">Save a second resume to compare. &quot;duplicate&quot; makes a copy to change and compare against.</p>;
  const changes = view.lines.filter((l) => l.op !== "same").length;

  return (
    <div className="space-y-8">
      <Field label={`compare "${current.name}" with`} className="max-w-sm">
        <Select value={other.id} onChange={(e) => setOtherId(e.target.value)}>
          {others.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </Select>
      </Field>
      <Panel title="scores">
        <p className={HINT}>Both graded with this resume&apos;s region, type, stage and target job. ATS is left out: it depends on each PDF&apos;s layout.</p>
        <div className="mt-3 space-y-3">
          {view.scores.map((s) => {
            const d = s.after - s.before;
            const better = s.key === "larp" ? d < 0 : d > 0;
            return (
              <div key={s.key} className="border-t border-line pt-2 first:border-t-0">
                <p className="flex flex-wrap gap-x-3">
                  <span className="font-semibold">{s.key}</span>
                  <span className="tabular-nums text-muted">{s.before} <span aria-hidden="true">→</span><span className="sr-only">to</span> {s.after}</span>
                  {d !== 0 && <span className={cx("tabular-nums", better ? "text-good" : "text-bad")}>{d > 0 ? "+" : "−"}{Math.abs(d)}</span>}
                </p>
                {(s.gained.length > 0 || s.lost.length > 0) && (
                  <ul className="mt-1 space-y-0.5 text-sm">
                    {s.gained.map((m, i) => <li key={`g${i}`}><span className="text-muted">new: </span>{m}</li>)}
                    {s.lost.map((m, i) => <li key={`l${i}`} className="text-muted">gone: {m}</li>)}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </Panel>
      <Panel title="text" aside={<span className="tabular-nums">{changes} {changes === 1 ? "line" : "lines"} changed</span>}>
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={changedOnly} onChange={(e) => setChangedOnly(e.target.checked)} />
          changed lines only
        </label>
        <pre className="mt-2 max-h-[32rem] overflow-auto border border-line p-2 text-xs leading-normal whitespace-pre-wrap">
          {view.lines
            .filter((l) => !changedOnly || l.op !== "same")
            .map((l, i) => (
              <span key={i} className={cx("block", l.op === "add" && "text-good", l.op === "del" && "text-bad line-through")}>
                <span aria-hidden="true">{l.op === "add" ? "+ " : l.op === "del" ? "− " : "  "}</span>
                <span className="sr-only">{l.op === "add" ? "added: " : l.op === "del" ? "removed: " : ""}</span>
                {l.text}
              </span>
            ))}
        </pre>
      </Panel>
    </div>
  );
}
