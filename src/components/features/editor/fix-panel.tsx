/**
 * @file src/components/features/editor/fix-panel.tsx
 * @desc The fix panel: lists every mechanical fix that would change something, with before and
 *       after, and applies the ticked ones.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { useDeferredValue, useMemo, useRef, useState } from "react";
import { Button, HINT } from "@/components/ui";
import { useT } from "@/i18n/client";
import { applyFixes, type Change, previewFixes } from "@/lib/edit/fixes";
import { describePath } from "@/lib/edit/paths";
import type { Resume } from "@/lib/resume/types";
import { cx } from "@/lib/utils/cx";
import { keyed } from "@/lib/utils/keys";

const SHOWN = 4;

/**
 * Identify a change by where it lands and what it replaces, for its list key.
 * @param c - one previewed change
 * @returns the key text
 */
const changeId = (c: Change): string => `${c.path}:${c.before}`;

/**
 * Split a before and after pair into the shared start, the part that differs and the shared end.
 * @param a - the text before
 * @param b - the text after
 * @returns the shared prefix, the two differing middles and the shared suffix
 */
const split = (a: string, b: string): { pre: string; a: string; b: string; post: string } => {
  let p = 0;
  while (p < a.length && p < b.length && a[p] === b[p]) p++;
  let s = 0;
  while (s < a.length - p && s < b.length - p && a[a.length - 1 - s] === b[b.length - 1 - s]) s++;
  return {
    pre: a.slice(0, p),
    a: a.slice(p, a.length - s),
    b: b.slice(p, b.length - s),
    post: s ? a.slice(a.length - s) : "",
  };
};

/**
 * Renders one change as a removed line and an added line, with the differing part marked.
 * @param props - the change to show
 */
const Diff = ({ change }: { change: Change }) => {
  const d = split(change.before, change.after);
  const t = useT("editor");
  const where = describePath(
    change.path,
    (key) => (t.has(`paths.${key}`) ? t.dynamic(`paths.${key}`) : key),
    (name, n) => t("paths.item", { name, n }),
  );
  return (
    <li className="min-w-0">
      <p className="text-muted">{where}</p>
      <p className="grid grid-cols-[2ch_minmax(0,1fr)] break-words bg-bad/10 px-g1">
        <span aria-hidden="true" className="text-bad">
          −
        </span>
        <del className="min-w-0 no-underline">
          <span className="sr-only">{t("fixPanel.before")}</span>
          {d.pre}
          <span className="bg-bad/25">{d.a}</span>
          {d.post}
        </del>
      </p>
      <p className="grid grid-cols-[2ch_minmax(0,1fr)] break-words bg-good/10 px-g1">
        <span aria-hidden="true" className="text-good">
          +
        </span>
        <ins className="min-w-0 no-underline">
          <span className="sr-only">{t("fixPanel.after")}</span>
          {change.after ? (
            <>
              {d.pre}
              <span className="bg-good/25">{d.b}</span>
              {d.post}
            </>
          ) : (
            <span className="text-muted">{t("fixPanel.removed")}</span>
          )}
        </ins>
      </p>
    </li>
  );
};

/**
 * Renders the fix dialog. Nothing here writes new content: the fixes only change form (dates,
 * casing, punctuation, order, links).
 * @param props - the resume and the handler that receives the fixed resume and the count applied
 */
export const FixPanel = ({
  resume,
  onApply,
}: {
  resume: Resume;
  onApply: (next: Resume, count: number) => void;
}) => {
  const t = useT("editor");
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [off, setOff] = useState<ReadonlySet<string>>(new Set());
  const deferred = useDeferredValue(resume);
  const groups = useMemo(() => previewFixes(deferred), [deferred]);
  const total = groups.reduce((n, g) => n + g.changes.length, 0);
  const chosen = groups.filter((g) => !off.has(g.fix.id));
  const count = chosen.reduce((n, g) => n + g.changes.length, 0);

  const show = () => {
    if (!total) return;
    setOff(new Set());
    setOpen(true);
    dialog.current?.showModal();
  };

  return (
    <>
      <Button aria-haspopup="dialog" aria-disabled={!total || undefined} onClick={show}>
        {total ? (
          <>
            {t("fixPanel.open")} <span className="text-muted tabular-nums">({total})</span>
          </>
        ) : (
          t("fixPanel.none")
        )}
      </Button>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: the click closes on the backdrop; Escape closes a modal dialog natively. */}
      <dialog
        ref={dialog}
        aria-labelledby="fix-title"
        className="m-auto max-h-[min(44rem,calc(100dvh-2rem))] w-[min(46rem,calc(100vw-2rem))] flex-col border border-fg bg-bg p-0 text-fg text-sm shadow-[6px_6px_0_0_var(--line)] outline-none backdrop:bg-black/50 open:flex"
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      >
        {open && (
          <>
            <div className="flex items-start justify-between gap-g4 border-line border-b px-g4 py-g3">
              <div>
                <h2 id="fix-title" className="font-semibold">
                  {t("fixPanel.title")}
                </h2>
                <p className={cx(HINT, "mt-g1")}>{t("fixPanel.about")}</p>
              </div>
              <Button
                variant="ghost"
                aria-label={t("fixPanel.close")}
                onClick={() => dialog.current?.close()}
              >
                <span aria-hidden="true">✕</span>
              </Button>
            </div>
            <div className="min-h-0 flex-auto space-y-g4 overflow-y-auto px-g4 py-g3">
              {groups.map(({ fix, changes }) => {
                const on = !off.has(fix.id);
                return (
                  <section key={fix.id} aria-label={t.dynamic(`fixes.${fix.id}`)}>
                    <label className="flex min-h-10 cursor-pointer items-center gap-g2 sm:min-h-8">
                      <input
                        type="checkbox"
                        className="size-4 accent-fg"
                        checked={on}
                        onChange={(e) =>
                          setOff((prev) => {
                            const next = new Set(prev);
                            if (e.target.checked) next.delete(fix.id);
                            else next.add(fix.id);
                            return next;
                          })
                        }
                      />
                      <span className={cx("min-w-0 flex-1", !on && "text-muted line-through")}>
                        {t.dynamic(`fixes.${fix.id}`)}
                      </span>
                      <span className="shrink-0 text-muted text-xs tabular-nums">
                        {t("fixPanel.changes", { n: changes.length })}
                      </span>
                    </label>
                    <div className={cx("ml-g5 text-xs", !on && "opacity-45")}>
                      <ul className="space-y-g2">
                        {keyed(changes.slice(0, SHOWN), changeId).map(({ key, item: c }) => (
                          <Diff key={key} change={c} />
                        ))}
                      </ul>
                      {changes.length > SHOWN && (
                        <details className="mt-g2">
                          <summary className="disclosure flex min-h-10 items-center text-muted sm:min-h-6">
                            {t("fixPanel.more", { n: changes.length - SHOWN })}
                          </summary>
                          <ul className="mt-g2 space-y-g2">
                            {keyed(changes.slice(SHOWN), changeId).map(({ key, item: c }) => (
                              <Diff key={key} change={c} />
                            ))}
                          </ul>
                        </details>
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center justify-end gap-g2 border-line border-t px-g4 py-g3">
              <Button onClick={() => dialog.current?.close()}>{t("fixPanel.cancel")}</Button>
              <Button
                variant="primary"
                disabled={!count}
                onClick={() => {
                  const fixed = applyFixes(
                    resume,
                    chosen.map((g) => g.fix.id),
                  );
                  dialog.current?.close();
                  onApply(fixed.resume, fixed.changes.length);
                }}
              >
                {t("fixPanel.apply", { n: count })}
              </Button>
            </div>
          </>
        )}
      </dialog>
    </>
  );
};
