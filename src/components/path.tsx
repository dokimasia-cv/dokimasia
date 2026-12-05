import type { Finding, GradeResult } from "@/lib/grade";
import { pathTo100 } from "@/lib/grade/path";
import type { DocType } from "@/lib/resume/types";
import { BUTTON_SMALL as SMALL } from "./ui";

// Per score, what it would take to reach 100 (or 0 for LARP), biggest gain first.
export function PathTo100({ result, docType, onFix, onJump }: { result: GradeResult; docType: DocType; onFix?: (f: Finding) => void; onJump?: (f: Finding) => void }) {
  const paths = pathTo100(result, docType);
  if (paths.every((p) => p.score === p.target)) return <p className="text-good">Every score is at its best.</p>;
  // Only the first unfinished score starts open, so the panel reads as one next step.
  const first = paths.find((p) => p.score !== p.target)?.key;
  return (
    <div className="space-y-g2">
      {paths.map((p) => (
        <details key={p.key} open={p.key === first} className="border-t border-line pt-g2 first:border-t-0 first:pt-0">
          <summary className="disclosure flex min-h-10 flex-wrap items-center gap-x-g3 sm:min-h-8">
            <h3 className="font-semibold">{p.key}</h3>
            <span className="tabular-nums text-muted">
              {p.score} <span aria-hidden="true">→</span><span className="sr-only">to</span> {p.target}
            </span>
            <span className="ml-auto text-xs text-muted">{p.score === p.target ? "done" : `${p.steps.length} ${p.steps.length === 1 ? "step" : "steps"}`}</span>
          </summary>
          {p.score !== p.target && !p.steps.length && <p className="pb-g3 text-sm text-muted">Nothing left to earn here; the gap is rounding.</p>}
          <ul className="mt-g2 space-y-g2 pb-g3">
            {p.steps.map((s, i) => (
              <li key={i} className="grid grid-cols-[5ch_minmax(0,1fr)] gap-x-g3">
                <span className="text-right tabular-nums text-good">
                  <span aria-hidden="true">+{s.gain}</span>
                  <span className="sr-only">up to {s.gain} points</span>
                </span>
                <span className="min-w-0 max-w-prose">
                  {s.text}
                  {s.evidence && <span className="mt-0.5 block break-words border-l border-edge pl-g2 text-xs text-muted">{s.evidence}</span>}
                  {s.finding && ((s.finding.fix && onFix) || (s.finding.path && onJump)) && (
                    <span className="mt-g1 flex gap-g1">
                      {s.finding.fix && onFix && <button type="button" className={SMALL} onClick={() => onFix(s.finding!)}>fix</button>}
                      {s.finding.path && onJump && <button type="button" className={SMALL} onClick={() => onJump(s.finding!)}>edit</button>}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </details>
      ))}
      <p className="text-xs text-muted">Gains are the most each step adds. Caps can make the total land below the sum.</p>
    </div>
  );
}
