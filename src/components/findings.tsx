import type { Finding, GradeResult } from "@/lib/grade";

const GROUPS = ["match", "ats", "professionalism", "personality", "hirability", "larp"] as const;

// `kind` feeds the data-kind attribute the show filter and the counts use.
function sign(group: string, f: Finding): { mark: string; cls: string; kind: "good" | "bad" | "neutral" } {
  if (f.delta === 0) return { mark: "·", cls: "text-muted", kind: "neutral" };
  // For LARP, points added are bad.
  const good = group === "larp" ? f.delta < 0 : f.delta > 0;
  return { mark: `${f.delta > 0 ? "+" : "−"}${Math.abs(f.delta)}`, cls: good ? "text-good" : "text-bad", kind: good ? "good" : "bad" };
}

const LIST = "mt-2 space-y-2";
const ITEM = "grid grid-cols-[5ch_minmax(0,1fr)] gap-x-3";
const MARK = "text-right tabular-nums";
const BODY = "min-w-0 max-w-prose";
const EVIDENCE = "mt-0.5 block break-words border-l border-edge pl-2 text-xs text-muted";

// One score's findings, biggest first.
export function FindingList({ findings, group = "" }: { findings: Finding[]; group?: string }) {
  const sorted = [...findings].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  return (
    <ul className={LIST}>
      {sorted.map((f, i) => {
        const { mark, cls, kind } = sign(group, f);
        return (
          <li key={`${f.id}-${i}`} data-kind={kind} className={ITEM}>
            <span className={`${MARK} ${cls}`}>{mark}</span>
            <span className={BODY}>
              {f.message}
              {f.evidence && <span className={EVIDENCE}>{f.evidence}</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function Findings({ result }: { result: GradeResult }) {
  return (
    <div className="space-y-2">
      {GROUPS.map((g) => {
        const s = result[g];
        if (!s?.findings.length) return null;
        const sorted = [...s.findings].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
        const issues = sorted.filter((f) => sign(g, f).kind === "bad").length;
        const wins = sorted.filter((f) => sign(g, f).kind === "good").length;
        return (
          <details key={g} open className="border-t border-line pt-2 first:border-t-0 first:pt-0">
            <summary className="disclosure flex min-h-10 flex-wrap items-center gap-x-3 sm:min-h-8">
              <h3 className="font-semibold">{g}</h3>
              <span className="tabular-nums text-muted">{s.score}</span>
              <span className="ml-auto text-xs text-muted">
                {issues} {issues === 1 ? "issue" : "issues"} · {wins} {wins === 1 ? "win" : "wins"}
                {g === "larp" && " · added points are bad"}
              </span>
            </summary>
            <ul className={`${LIST} pb-3`}>
              {sorted.map((f, i) => {
                const { mark, cls, kind } = sign(g, f);
                return (
                  <li key={`${f.id}-${i}`} data-kind={kind} className={ITEM}>
                    <span className={`${MARK} ${cls}`}>{mark}</span>
                    <span className={BODY}>
                      {f.message}
                      {f.evidence && <span className={EVIDENCE}>{f.evidence}</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
          </details>
        );
      })}
    </div>
  );
}

// Flags are not findings: they never move a score, so they get their own look.
export function Flags({ flags }: { flags: Finding[] }) {
  if (!flags.length) return <p className="text-muted">Nothing flagged.</p>;
  return (
    <ul className="space-y-2">
      {flags.map((f, i) => (
        <li key={`${f.id}-${i}`} className="grid grid-cols-[5ch_minmax(0,1fr)] gap-x-3">
          <span className="text-right text-warn">
            <span aria-hidden="true">[!]</span>
            <span className="sr-only">Flag:</span>
          </span>
          <span className={BODY}>
            {f.message}
            {f.evidence && <span className={EVIDENCE}>{f.evidence}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
