/**
 * @file src/components/features/compare/compare.tsx
 * @desc Side by side comparison of two saved resumes: how each score moved, which findings came and
 *       went, and every line that changed.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { useState } from "react";
import { Field, HINT, Panel, Select } from "@/components/ui";
import { useT } from "@/i18n/client";
import { compareGrades, lineDiff } from "@/lib/edit/diff";
import { type GradeOptions, type GradeResult, grade } from "@/lib/grade";
import { toMarkdown } from "@/lib/render/markdown";
import type { SavedResume } from "@/lib/store/db";
import { cx } from "@/lib/utils/cx";
import { keyed } from "@/lib/utils/keys";

/**
 * Renders the comparison of the open resume against another saved one, picked from a list.
 * @param props - the open resume, the saved resumes to compare with, its grade, and the grading
 *   options
 */
export const Compare = ({
  current,
  items,
  result,
  opts,
}: {
  current: SavedResume;
  items: SavedResume[];
  result: GradeResult;
  opts: Omit<GradeOptions, "layout">;
}) => {
  const tg = useT("grade");
  const others = items.filter((r) => r.id !== current.id);
  const [otherId, setOtherId] = useState(others[0]?.id ?? "");
  const other = others.find((r) => r.id === otherId) ?? others[0];
  const [changedOnly, setChangedOnly] = useState(true);

  // The React compiler memoizes this.
  const view = (() => {
    if (!other) return null;
    // Graded with this resume's settings, so only the content differs.
    const before = grade(other.resume, opts);
    const lines = lineDiff(
      toMarkdown(other.resume)
        .split("\n")
        .filter((l) => l.trim()),
      toMarkdown(current.resume)
        .split("\n")
        .filter((l) => l.trim()),
    );
    return { scores: compareGrades(before, result), lines };
  })();

  if (!other || !view)
    return (
      <p className="text-muted">
        Save a second resume to compare. &quot;duplicate&quot; makes a copy to change and compare
        against.
      </p>
    );
  const changes = view.lines.filter((l) => l.op !== "same").length;

  return (
    <div className="space-y-g5">
      <Field label={`compare "${current.name}" with`} className="max-w-sm">
        <Select value={other.id} onChange={(e) => setOtherId(e.target.value)}>
          {others.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </Select>
      </Field>
      <Panel title="scores">
        <p className={HINT}>
          Both graded with this resume&apos;s region, type, stage and target job. ATS is left out:
          it depends on each PDF&apos;s layout.
        </p>
        <div className="mt-g3 space-y-g3">
          {view.scores.map((s) => {
            const d = s.after - s.before;
            const better = s.key === "larp" ? d < 0 : d > 0;
            return (
              <div key={s.key} className="border-line border-t pt-g2 first:border-t-0">
                <p className="flex flex-wrap gap-x-g3">
                  <span className="font-semibold">{s.key}</span>
                  <span className="text-muted tabular-nums">
                    {s.before} <span aria-hidden="true">→</span>
                    <span className="sr-only">to</span> {s.after}
                  </span>
                  {d !== 0 && (
                    <span className={cx("tabular-nums", better ? "text-good" : "text-bad")}>
                      {d > 0 ? "+" : "−"}
                      {Math.abs(d)}
                    </span>
                  )}
                </p>
                {(s.gained.length > 0 || s.lost.length > 0) && (
                  <ul className="mt-g1 space-y-0.5 text-sm">
                    {keyed(s.gained, (m) => JSON.stringify(m)).map(({ key, item: m }) => (
                      <li key={`g${key}`}>
                        <span className="text-muted">new: </span>
                        {tg.msg(m)}
                      </li>
                    ))}
                    {keyed(s.lost, (m) => JSON.stringify(m)).map(({ key, item: m }) => (
                      <li key={`l${key}`} className="text-muted">
                        gone: {tg.msg(m)}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </Panel>
      <Panel
        title="text"
        aside={
          <span className="tabular-nums">
            {changes} {changes === 1 ? "line" : "lines"} changed
          </span>
        }
      >
        <label className="flex items-center gap-g2 text-xs">
          <input
            type="checkbox"
            checked={changedOnly}
            onChange={(e) => setChangedOnly(e.target.checked)}
          />
          changed lines only
        </label>
        <pre className="mt-g2 max-h-[32rem] overflow-auto whitespace-pre-wrap border border-line p-g2 text-xs leading-normal">
          {keyed(
            view.lines.filter((l) => !changedOnly || l.op !== "same"),
            (l) => `${l.op}:${l.text}`,
          ).map(({ key, item: l }) => (
            <span
              key={key}
              className={cx(
                "block",
                l.op === "add" && "text-good",
                l.op === "del" && "text-bad line-through",
              )}
            >
              <span aria-hidden="true">{l.op === "add" ? "+ " : l.op === "del" ? "− " : "  "}</span>
              <span className="sr-only">
                {l.op === "add" ? "added: " : l.op === "del" ? "removed: " : ""}
              </span>
              {l.text}
            </span>
          ))}
        </pre>
      </Panel>
    </div>
  );
};
