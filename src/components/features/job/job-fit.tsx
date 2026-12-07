/**
 * @file src/components/features/job/job-fit.tsx
 * @desc Job fit display: the match score breakdown and skill chips.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { useT } from "@/i18n/client";
import type { Finding } from "@/lib/grade/types";
import { cx } from "@/lib/utils/cx";

const LABELS: Record<string, string> = {
  "required-skills": "required skills",
  "preferred-skills": "nice to have",
  years: "years",
  level: "level",
  "company-stack": "their stack",
};

/**
 * Renders the match score and the parts it is made of, each as a bar of points earned out of its
 * share.
 * @param props - the score and the match findings
 */
export const FitBreakdown = ({ score, findings }: { score: number; findings: Finding[] }) => {
  const parts = findings.flatMap((f) => (f.max && LABELS[f.id] ? [{ ...f, max: f.max }] : []));
  const tg = useT("grade");
  const tone = score >= 75 ? "text-good" : score >= 50 ? "text-warn" : "text-bad";
  return (
    <div className="grid gap-g4 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:gap-g5">
      <p className="flex items-baseline gap-g2">
        <span className={cx("font-semibold text-2xl tabular-nums", tone)}>{score}</span>
        <span className="text-muted text-xs">match</span>
      </p>
      <dl className="space-y-g2">
        {parts.map((f) => (
          <div
            key={f.id}
            className="grid grid-cols-[12ch_minmax(0,1fr)_7ch] items-center gap-x-g3 text-xs"
          >
            <dt className="text-muted">{LABELS[f.id]}</dt>
            <dd aria-hidden="true" className="h-1.5 bg-line">
              <span
                className={cx(
                  "block h-full",
                  f.delta >= f.max * 0.75
                    ? "bg-good"
                    : f.delta >= f.max * 0.4
                      ? "bg-warn"
                      : "bg-bad",
                )}
                style={{ width: `${Math.min(100, (f.delta / f.max) * 100)}%` }}
              />
            </dd>
            <dd className="text-right tabular-nums">
              {Math.round(f.delta)}
              <span className="text-muted">/{Math.round(f.max)}</span>
              <span className="sr-only"> points: {tg.msg(f.message)}</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
};

export type SkillState = "have" | "partly" | "missing";

/**
 * Renders a skill the job names, marked by what the resume shows.
 * @param props - the skill, its state and where the resume shows it
 */
export const SkillChip = ({
  name,
  state,
  via,
}: {
  name: string;
  state: SkillState;
  via?: string;
}) => {
  const look = {
    have: "border-good text-good",
    partly: "border-warn text-warn",
    missing: "border-bad/60 text-muted line-through decoration-bad/60",
  }[state];
  const said = via
    ? `counted through ${via}`
    : { have: "on your resume", partly: "only in your skills list", missing: "not on your resume" }[
        state
      ];
  return (
    <span
      title={said}
      className={cx(
        "inline-flex items-center gap-g1 whitespace-nowrap border px-g2 text-xs leading-6",
        look,
      )}
    >
      <span aria-hidden="true">{state === "have" ? "✓" : state === "partly" ? "~" : "×"}</span>
      {name}
      {via && <span className="text-muted">via {via}</span>}
      <span className="sr-only">, {said}</span>
    </span>
  );
};
