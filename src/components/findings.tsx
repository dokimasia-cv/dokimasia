import type { Finding, GradeResult } from "@/lib/grade";

const GROUPS = ["match", "ats", "professionalism", "personality", "hirability", "larp"] as const;
const SMALL = "border border-line px-2 text-xs hover:border-fg focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent";

function sign(group: string, f: Finding): { mark: string; cls: string; label: string } {
  if (f.delta === 0) return { mark: "·", cls: "text-muted", label: "no points" };
  // For LARP, points added are bad.
  const good = group === "larp" ? f.delta < 0 : f.delta > 0;
  return { mark: `${f.delta > 0 ? "+" : "−"}${Math.abs(f.delta)}`, cls: good ? "text-good" : "text-bad", label: `${f.delta > 0 ? "plus" : "minus"} ${Math.abs(f.delta)}` };
}

type Actions = {
  /** Shown as a "fix" button on findings that have a mechanical fix. */
  onFix?: (f: Finding) => void;
  /** Shown as an "edit" button on findings that point at a place in the resume. */
  onJump?: (f: Finding) => void;
};

function Buttons({ f, onFix, onJump }: { f: Finding } & Actions) {
  if (!(f.fix && onFix) && !(f.path && onJump)) return null;
  return (
    <span className="mt-0.5 flex gap-1">
      {f.fix && onFix && <button type="button" className={SMALL} onClick={() => onFix(f)}>fix</button>}
      {f.path && onJump && <button type="button" className={SMALL} onClick={() => onJump(f)}>edit</button>}
    </span>
  );
}

// One score's findings, biggest first.
export function FindingList({ findings, group = "", onFix, onJump }: { findings: Finding[]; group?: string } & Actions) {
  const sorted = [...findings].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  return (
    <ul className="mt-1 space-y-1">
      {sorted.map((f, i) => {
        const { mark, cls, label } = sign(group, f);
        return (
          <li key={`${f.id}-${i}`} className="grid grid-cols-[3.5rem_1fr] gap-2">
            <span className={`tabular-nums ${cls}`}><span aria-hidden="true">{mark}</span><span className="sr-only">{label}</span></span>
            <span>
              {f.message}
              {f.evidence && <span className="block break-words text-xs text-muted">{f.evidence}</span>}
              <Buttons f={f} onFix={onFix} onJump={onJump} />
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function Findings({ result, onFix, onJump }: { result: GradeResult } & Actions) {
  return (
    <div className="space-y-5">
      {GROUPS.map((g) => {
        const s = result[g];
        if (!s?.findings.length) return null;
        return (
          <div key={g}>
            <h3 className="text-muted">{g}</h3>
            <FindingList findings={s.findings} group={g} onFix={onFix} onJump={onJump} />
          </div>
        );
      })}
    </div>
  );
}

export function Flags({ flags, onJump }: { flags: Finding[] } & Pick<Actions, "onJump">) {
  if (!flags.length) return <p className="text-muted">Nothing flagged.</p>;
  return (
    <ul className="space-y-1">
      {flags.map((f, i) => (
        <li key={`${f.id}-${i}`} className="grid grid-cols-[1.5rem_1fr] gap-2">
          <span className="text-warn"><span aria-hidden="true">!</span><span className="sr-only">flag</span></span>
          <span>
            {f.message}
            {f.evidence && <span className="block text-xs text-muted">{f.evidence}</span>}
            <Buttons f={f} onJump={onJump} />
          </span>
        </li>
      ))}
    </ul>
  );
}
