import { Badge, Meter } from "@/components/ui";
import { SCORE_ROWS } from "@/const/scores";
import type { GradeResult } from "@/lib/grade";
import { rate } from "./rate";

export const Scores = ({
  result,
  fromExport,
  exportFailed,
}: {
  result: GradeResult;
  fromExport?: boolean;
  exportFailed?: boolean;
}) => {
  return (
    <div>
      <dl className="space-y-g4">
        {SCORE_ROWS.map(({ key, label, hint }) => {
          const s = result[key];
          if (key === "match" && !s) return null;
          const r = s ? rate(key, s.score) : null;
          return (
            <div key={key}>
              <div className="flex items-baseline justify-between gap-g3">
                <dt className="min-w-0">
                  {label}
                  <span className="block text-muted text-xs">
                    {!s
                      ? exportFailed
                        ? "could not read the exported pdf; upload yours"
                        : "reading the exported pdf"
                      : key === "ats" && fromExport
                        ? "graded on the exported pdf; upload yours to check it"
                        : hint}
                  </span>
                </dt>
                <dd className="flex shrink-0 items-baseline gap-g2">
                  {s && r ? (
                    <>
                      <span className="font-semibold text-lg tabular-nums">{s.score}</span>
                      <Badge tone={r.tone} className="min-w-[6ch] justify-center">
                        {r.word}
                      </Badge>
                    </>
                  ) : (
                    <span className="text-muted">n/a</span>
                  )}
                </dd>
              </div>
              {s && r && (
                <Meter className="mt-g2" value={s.score} tone={r.tone} label={`${label} score`} />
              )}
            </div>
          );
        })}
      </dl>
    </div>
  );
};
