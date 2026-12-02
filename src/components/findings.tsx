import type { Finding, GradeResult } from "@/lib/grade";

const GROUPS = ["match", "ats", "professionalism", "personality", "hirability", "larp"] as const;

function sign(group: string, f: Finding): { mark: string; cls: string } {
  if (f.delta === 0) return { mark: "·", cls: "text-muted" };
  // For LARP, points added are bad.
  const good = group === "larp" ? f.delta < 0 : f.delta > 0;
  return { mark: `${f.delta > 0 ? "+" : "−"}${Math.abs(f.delta)}`, cls: good ? "text-good" : "text-bad" };
}

// One score's findings, biggest first.
export function FindingList({ findings, group = "" }: { findings: Finding[]; group?: string }) {
  const sorted = [...findings].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  return (
    <ul className="mt-1 space-y-1">
      {sorted.map((f, i) => {
        const { mark, cls } = sign(group, f);
        return (
          <li key={`${f.id}-${i}`} className="grid grid-cols-[3.5rem_1fr] gap-2">
            <span className={`tabular-nums ${cls}`}>{mark}</span>
            <span>
              {f.message}
              {f.evidence && <span className="block break-words text-xs text-muted">{f.evidence}</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function Findings({ result }: { result: GradeResult }) {
  return (
    <div className="space-y-5">
      {GROUPS.map((g) => {
        const s = result[g];
        if (!s?.findings.length) return null;
        const sorted = [...s.findings].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
        return (
          <div key={g}>
            <h3 className="text-muted">{g}</h3>
            <ul className="mt-1 space-y-1">
              {sorted.map((f, i) => {
                const { mark, cls } = sign(g, f);
                return (
                  <li key={`${f.id}-${i}`} className="grid grid-cols-[3.5rem_1fr] gap-2">
                    <span className={`tabular-nums ${cls}`}>{mark}</span>
                    <span>
                      {f.message}
                      {f.evidence && <span className="block break-words text-xs text-muted">{f.evidence}</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

export function Flags({ flags }: { flags: Finding[] }) {
  if (!flags.length) return <p className="text-muted">Nothing flagged.</p>;
  return (
    <ul className="space-y-1">
      {flags.map((f, i) => (
        <li key={`${f.id}-${i}`} className="grid grid-cols-[1.5rem_1fr] gap-2">
          <span className="text-warn">!</span>
          <span>
            {f.message}
            {f.evidence && <span className="block text-xs text-muted">{f.evidence}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
