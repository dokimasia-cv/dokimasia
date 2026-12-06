/**
 * @file src/components/features/grade/path.tsx
 * @desc The path to 100: what it would take for each score to reach full marks.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { BUTTON_SMALL as SMALL } from "@/components/ui";
import type { Finding, GradeResult } from "@/lib/grade";
import { pathTo100 } from "@/lib/grade/path";
import type { DocType } from "@/lib/resume/types";
import { keyed } from "@/lib/utils/keys";

/**
 * Renders, per score, what it would take to reach 100 (or 0 for LARP), biggest gain first.
 * @param props - the grade, document type and the fix and jump handlers
 */
export const PathTo100 = ({
  result,
  docType,
  onFix,
  onJump,
}: {
  result: GradeResult;
  docType: DocType;
  onFix?: (f: Finding) => void;
  onJump?: (f: Finding) => void;
}) => {
  const paths = pathTo100(result, docType);
  if (paths.every((p) => p.score === p.target))
    return <p className="text-good">Every score is at its best.</p>;
  // Only the first unfinished score starts open, so the panel reads as one next step.
  const first = paths.find((p) => p.score !== p.target)?.key;
  return (
    <div className="space-y-g2">
      {paths.map((p) => (
        <details
          key={p.key}
          open={p.key === first}
          className="border-line border-t pt-g2 first:border-t-0 first:pt-0"
        >
          <summary className="disclosure flex min-h-10 flex-wrap items-center gap-x-g3 sm:min-h-8">
            <h3 className="font-semibold">{p.key}</h3>
            <span className="text-muted tabular-nums">
              {p.score} <span aria-hidden="true">→</span>
              <span className="sr-only">to</span> {p.target}
            </span>
            <span className="ml-auto text-muted text-xs">
              {p.score === p.target
                ? "done"
                : `${p.steps.length} ${p.steps.length === 1 ? "step" : "steps"}`}
            </span>
          </summary>
          {p.score !== p.target && !p.steps.length && (
            <p className="pb-g3 text-muted text-sm">
              Nothing left to earn here; the gap is rounding.
            </p>
          )}
          <ul className="mt-g2 space-y-g2 pb-g3">
            {keyed(p.steps, (s) => s.text).map(({ key, item: s }) => (
              <li key={key} className="grid grid-cols-[5ch_minmax(0,1fr)] gap-x-g3">
                <span className="text-right text-good tabular-nums">
                  <span aria-hidden="true">+{s.gain}</span>
                  <span className="sr-only">up to {s.gain} points</span>
                </span>
                <span className="min-w-0 max-w-prose">
                  {s.text}
                  {s.evidence && (
                    <span className="mt-0.5 block break-words border-edge border-l pl-g2 text-muted text-xs">
                      {s.evidence}
                    </span>
                  )}
                  {s.finding && ((s.finding.fix && onFix) || (s.finding.path && onJump)) && (
                    <span className="mt-g1 flex gap-g1">
                      {s.finding.fix && onFix && (
                        <button
                          type="button"
                          className={SMALL}
                          onClick={() => s.finding && onFix(s.finding)}
                        >
                          fix
                        </button>
                      )}
                      {s.finding.path && onJump && (
                        <button
                          type="button"
                          className={SMALL}
                          onClick={() => s.finding && onJump(s.finding)}
                        >
                          edit
                        </button>
                      )}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </details>
      ))}
      <p className="text-muted text-xs">
        Gains are the most each step adds. Caps can make the total land below the sum.
      </p>
    </div>
  );
};
