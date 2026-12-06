import { BUTTON_SMALL as SMALL } from "@/components/ui";
import type { Finding, GradeResult } from "@/lib/grade";

const GROUPS = ["match", "ats", "professionalism", "personality", "hirability", "larp"] as const;

// `kind` feeds the data-kind attribute the show filter and the counts use.
const sign = (
  group: string,
  f: Finding,
): { mark: string; cls: string; kind: "good" | "bad" | "neutral"; label: string } => {
  if (f.delta === 0) return { mark: "·", cls: "text-muted", kind: "neutral", label: "no points" };
  // For LARP, points added are bad.
  const good = group === "larp" ? f.delta < 0 : f.delta > 0;
  return {
    mark: `${f.delta > 0 ? "+" : "−"}${Math.abs(f.delta)}`,
    cls: good ? "text-good" : "text-bad",
    kind: good ? "good" : "bad",
    label: `${f.delta > 0 ? "plus" : "minus"} ${Math.abs(f.delta)}`,
  };
};

type Actions = {
  /** Shown as a "fix" button on findings that have a mechanical fix. */
  onFix?: (f: Finding) => void;
  /** Shown as an "edit" button on findings that point at a place in the resume. */
  onJump?: (f: Finding) => void;
};

const Buttons = ({ f, onFix, onJump }: { f: Finding } & Actions) => {
  if (!(f.fix && onFix) && !(f.path && onJump)) return null;
  return (
    <span className="mt-g1 flex gap-g1">
      {f.fix && onFix && (
        <button type="button" className={SMALL} onClick={() => onFix(f)}>
          fix
        </button>
      )}
      {f.path && onJump && (
        <button type="button" className={SMALL} onClick={() => onJump(f)}>
          edit
        </button>
      )}
    </span>
  );
};

const LIST = "mt-g2 space-y-g2";
const ITEM = "grid grid-cols-[5ch_minmax(0,1fr)] gap-x-g3";
const MARK = "text-right tabular-nums";
const BODY = "min-w-0 max-w-prose";
const EVIDENCE = "mt-0.5 block break-words border-l border-edge pl-g2 text-xs text-muted";

// One score's findings, biggest first.
export const FindingList = ({
  findings,
  group = "",
  className = "",
  onFix,
  onJump,
}: { findings: Finding[]; group?: string; className?: string } & Actions) => {
  const sorted = [...findings].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  return (
    <ul className={`${LIST} ${className}`}>
      {sorted.map((f, i) => {
        const { mark, cls, kind, label } = sign(group, f);
        return (
          <li key={`${f.id}-${i}`} data-kind={kind} className={ITEM}>
            <span className={`${MARK} ${cls}`}>
              <span aria-hidden="true">{mark}</span>
              <span className="sr-only">{label}</span>
            </span>
            <span className={BODY}>
              {f.message}
              {f.evidence && <span className={EVIDENCE}>{f.evidence}</span>}
              <Buttons f={f} onFix={onFix} onJump={onJump} />
            </span>
          </li>
        );
      })}
    </ul>
  );
};

export const Findings = ({ result, onFix, onJump }: { result: GradeResult } & Actions) => {
  return (
    <div className="space-y-g2">
      {GROUPS.map((g) => {
        const s = result[g];
        if (!s?.findings.length) return null;
        const issues = s.findings.filter((f) => sign(g, f).kind === "bad").length;
        const wins = s.findings.filter((f) => sign(g, f).kind === "good").length;
        return (
          <details key={g} open className="border-line border-t pt-g2 first:border-t-0 first:pt-0">
            <summary className="disclosure flex min-h-10 flex-wrap items-center gap-x-g3 sm:min-h-8">
              <h3 className="font-semibold">{g}</h3>
              <span className="text-muted tabular-nums">{s.score}</span>
              <span className="text-muted text-xs">
                starts at{" "}
                {Math.round(s.start ?? s.score - s.findings.reduce((n, f) => n + f.delta, 0))}
              </span>
              <span className="ml-auto text-muted text-xs">
                {issues} {issues === 1 ? "issue" : "issues"} · {wins} {wins === 1 ? "win" : "wins"}
                {g === "larp" && " · added points are bad"}
              </span>
            </summary>
            <FindingList
              findings={s.findings}
              group={g}
              className="pb-g3"
              onFix={onFix}
              onJump={onJump}
            />
          </details>
        );
      })}
    </div>
  );
};

// Flags are not findings: they never move a score, so they get their own look.
export const Flags = ({ flags, onJump }: { flags: Finding[] } & Pick<Actions, "onJump">) => {
  if (!flags.length) return <p className="text-muted">Nothing flagged.</p>;
  return (
    <ul className="space-y-g2">
      {flags.map((f, i) => (
        <li key={`${f.id}-${i}`} className="grid grid-cols-[5ch_minmax(0,1fr)] gap-x-g3">
          <span className="text-right text-warn">
            <span aria-hidden="true">[!]</span>
            <span className="sr-only">Flag:</span>
          </span>
          <span className={BODY}>
            {f.message}
            {f.evidence && <span className={EVIDENCE}>{f.evidence}</span>}
            <Buttons f={f} onJump={onJump} />
          </span>
        </li>
      ))}
    </ul>
  );
};
