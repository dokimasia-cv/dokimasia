/**
 * @file src/components/features/grade/findings.tsx
 * @desc Lists of grader findings and flags, with fix and jump buttons.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";
import { BUTTON_SMALL as SMALL } from "@/components/ui";
import { useT } from "@/i18n/client";
import { type Msg, msg } from "@/i18n/msg";
import type { Finding, GradeResult } from "@/lib/grade";
import { keyed } from "@/lib/utils/keys";

const GROUPS = ["match", "ats", "professionalism", "personality", "hirability", "larp"] as const;

/**
 * Work out how a finding is marked: its sign, colour, kind and label. `kind` feeds the data-kind
 * attribute that the show filter and the counts use.
 * @param group - the score group, since added LARP points are bad
 * @param f - the finding
 * @returns the mark, class name, kind and label
 */
const sign = (
  group: string,
  f: Finding,
): { mark: string; cls: string; kind: "good" | "bad" | "neutral"; label: Msg } => {
  if (f.delta === 0)
    return { mark: "·", cls: "text-muted", kind: "neutral", label: msg("grade.findings.noPoints") };
  // For LARP, points added are bad.
  const good = group === "larp" ? f.delta < 0 : f.delta > 0;
  return {
    mark: `${f.delta > 0 ? "+" : "−"}${Math.abs(f.delta)}`,
    cls: good ? "text-good" : "text-bad",
    kind: good ? "good" : "bad",
    label: msg(f.delta > 0 ? "grade.findings.plus" : "grade.findings.minus", {
      n: Math.abs(f.delta),
    }),
  };
};

type Actions = {
  /** Shown as a "fix" button on findings that have a mechanical fix. */
  onFix?: (f: Finding) => void;
  /** Shown as an "edit" button on findings that point at a place in the resume. */
  onJump?: (f: Finding) => void;
};

/**
 * Renders the fix and edit buttons for a finding, or nothing when it has neither.
 * @param props - the finding and the fix and jump handlers
 */
const Buttons = ({ f, onFix, onJump }: { f: Finding } & Actions) => {
  const t = useT("grade", "findings");
  if (!(f.fix && onFix) && !(f.path && onJump)) return null;
  return (
    <span className="mt-g1 flex gap-g1">
      {f.fix && onFix && (
        <button type="button" className={SMALL} onClick={() => onFix(f)}>
          {t("fix")}
        </button>
      )}
      {f.path && onJump && (
        <button type="button" className={SMALL} onClick={() => onJump(f)}>
          {t("edit")}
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

/**
 * Renders one score's findings, biggest first.
 * @param props - the findings, the score group, a class name and the fix and jump handlers
 */
export const FindingList = ({
  findings,
  group = "",
  className = "",
  onFix,
  onJump,
}: { findings: Finding[]; group?: string; className?: string } & Actions) => {
  const t = useT("grade");
  const sorted = [...findings].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  return (
    <ul className={`${LIST} ${className}`}>
      {keyed(sorted, (f) => f.id).map(({ key, item: f }) => {
        const { mark, cls, kind, label } = sign(group, f);
        return (
          <li key={key} data-kind={kind} className={ITEM}>
            <span className={`${MARK} ${cls}`}>
              <span aria-hidden="true">{mark}</span>
              <span className="sr-only">{t.msg(label)}</span>
            </span>
            <span className={BODY}>
              {t.msg(f.message)}
              {f.evidence && <span className={EVIDENCE}>{t.msg(f.evidence)}</span>}
              <Buttons f={f} onFix={onFix} onJump={onJump} />
            </span>
          </li>
        );
      })}
    </ul>
  );
};

/**
 * Renders the findings of every score as collapsible groups with a count of issues.
 * @param props - the grade and the fix and jump handlers
 */
export const Findings = ({ result, onFix, onJump }: { result: GradeResult } & Actions) => {
  const t = useT("grade");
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
              <h3 className="font-semibold">{t(`scores.${g}.label`)}</h3>
              <span className="text-muted tabular-nums">{s.score}</span>
              <span className="text-muted text-xs">
                {t("findings.startsAt", {
                  n: Math.round(s.start ?? s.score - s.findings.reduce((n, f) => n + f.delta, 0)),
                })}
              </span>
              <span className="ml-auto text-muted text-xs">
                {t("findings.counts", { issues, wins })}
                {g === "larp" && t("findings.larpNote")}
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

/**
 * Renders flags. They are not findings and never move a score, so they get their own look.
 * @param props - the flags and the jump handler
 */
export const Flags = ({ flags, onJump }: { flags: Finding[] } & Pick<Actions, "onJump">) => {
  const t = useT("grade");
  if (!flags.length) return <p className="text-muted">{t("findings.nothingFlagged")}</p>;
  return (
    <ul className="space-y-g2">
      {keyed(flags, (f) => f.id).map(({ key, item: f }) => (
        <li key={key} className="grid grid-cols-[5ch_minmax(0,1fr)] gap-x-g3">
          <span className="text-right text-warn">
            <span aria-hidden="true">[!]</span>
            <span className="sr-only">{t("findings.flag")}</span>
          </span>
          <span className={BODY}>
            {t.msg(f.message)}
            {f.evidence && <span className={EVIDENCE}>{t.msg(f.evidence)}</span>}
            <Buttons f={f} onJump={onJump} />
          </span>
        </li>
      ))}
    </ul>
  );
};
