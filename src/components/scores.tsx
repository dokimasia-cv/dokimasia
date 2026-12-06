import type { GradeResult } from "@/lib/grade";
import { Badge, Meter, type Tone } from "./ui";

export const SCORE_ROWS = [
  { key: "ats", label: "ats", hint: "can software parse it" },
  { key: "professionalism", label: "professionalism", hint: "writing and format" },
  { key: "personality", label: "personality", hint: "who you are" },
  { key: "hirability", label: "hirability", hint: "phone-screen odds" },
  { key: "larp", label: "larp", hint: "↓ lower is better" },
  { key: "match", label: "match", hint: "fit for the target job" },
] as const;

// A word next to every number, so colour is never the only cue.
// LARP runs the other way: a low number is the good one.
export function rate(key: string, score: number): { tone: Tone; word: string } {
  if (key === "larp")
    return score <= 20
      ? { tone: "good", word: "low" }
      : score >= 45
        ? { tone: "bad", word: "high" }
        : { tone: "ok", word: "some" };
  return score >= 75
    ? { tone: "good", word: "good" }
    : score < 50
      ? { tone: "bad", word: "weak" }
      : { tone: "ok", word: "ok" };
}

export function Scores({
  result,
  fromExport,
  exportFailed,
}: {
  result: GradeResult;
  fromExport?: boolean;
  exportFailed?: boolean;
}) {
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
}
