import type { Finding, GradeResult } from "@/lib/grade";
import { Badge, Meter, cx, toneClass, type Tone } from "./ui";

export const SCORE_ROWS = [
  { key: "ats", label: "ats", hint: "can software parse it" },
  { key: "professionalism", label: "professionalism", hint: "writing and format" },
  { key: "personality", label: "personality", hint: "who you are" },
  { key: "hirability", label: "hirability", hint: "phone-screen odds" },
  { key: "larp", label: "larp", hint: "↓ lower is better" },
  { key: "match", label: "match", hint: "fit for the target job" },
] as const;

type Key = (typeof SCORE_ROWS)[number]["key"];

// A word next to every number, so colour is never the only cue.
// LARP runs the other way: a low number is the good one.
export function rate(key: string, score: number): { tone: Tone; word: string } {
  if (key === "larp") return score <= 20 ? { tone: "good", word: "low" } : score >= 45 ? { tone: "bad", word: "high" } : { tone: "ok", word: "some" };
  return score >= 75 ? { tone: "good", word: "good" } : score < 50 ? { tone: "bad", word: "weak" } : { tone: "ok", word: "ok" };
}

function worst(findings: Finding[], sign: 1 | -1): Finding | undefined {
  return [...findings].filter((f) => f.delta * sign < 0).sort((a, b) => (a.delta - b.delta) * sign)[0];
}

// What to look at first, read straight off the scores and their findings.
function takeaway(result: GradeResult) {
  const rows: { label: string; text: string; delta?: string; tone: Tone }[] = [];
  const graded = (["ats", "professionalism", "personality", "hirability", "match"] as Key[]).flatMap((key) => (result[key] ? [{ key, s: result[key]! }] : []));
  const weakest = [...graded].sort((a, b) => a.s.score - b.s.score)[0];
  const larpHigh = rate("larp", result.larp.score).tone === "bad";
  if (graded.every(({ key, s }) => rate(key, s.score).tone === "good") && rate("larp", result.larp.score).tone === "good") {
    return [{ label: "summary", text: "Every score is in the good range.", tone: "good" as Tone }];
  }
  if (weakest) {
    rows.push({ label: "weakest", text: `${weakest.key} at ${weakest.s.score}`, tone: rate(weakest.key, weakest.s.score).tone });
    const loss = worst(weakest.s.findings, 1);
    if (loss) rows.push({ label: "fix first", text: loss.message, delta: `−${Math.abs(loss.delta)}`, tone: "bad" });
  }
  if (larpHigh) {
    const driver = worst(result.larp.findings, -1);
    rows.push({ label: "larp", text: driver ? driver.message : `high at ${result.larp.score}`, delta: driver ? `+${driver.delta}` : undefined, tone: "bad" });
  }
  return rows;
}

export function Scores({ result, fromExport, exportFailed }: { result: GradeResult; fromExport?: boolean; exportFailed?: boolean }) {
  const summary = takeaway(result);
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
                  <span className="block text-xs text-muted">
                    {!s ? (exportFailed ? "could not read the exported pdf; upload yours" : "reading the exported pdf") : key === "ats" && fromExport ? "graded on the exported pdf; upload yours to check it" : hint}
                  </span>
                </dt>
                <dd className="flex shrink-0 items-baseline gap-g2">
                  {s && r ? (
                    <>
                      <span className="text-lg font-semibold tabular-nums">{s.score}</span>
                      <Badge tone={r.tone} className="min-w-[6ch] justify-center">{r.word}</Badge>
                    </>
                  ) : (
                    <span className="text-muted">n/a</span>
                  )}
                </dd>
              </div>
              {s && r && <Meter className="mt-g2" value={s.score} tone={r.tone} label={`${label} score`} />}
            </div>
          );
        })}
      </dl>
      {summary.length > 0 && (
        <dl className="mt-g4 space-y-g2 border-t border-line pt-g4 text-xs">
          {summary.map((row) => (
            <div key={row.label} className="grid grid-cols-[9ch_minmax(0,1fr)] gap-x-g2">
              <dt className="text-muted">{row.label}</dt>
              <dd className="break-words">
                {row.delta && <span className={cx("mr-[1ch] tabular-nums", toneClass(row.tone))}>{row.delta}</span>}
                {row.text}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
