/**
 * @file src/components/features/grade/score-line.tsx
 * @desc One 0 to 100 score as the resume scores show it: label, number, word, meter.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import type { ReactNode } from "react";
import { Badge, Meter } from "@/components/ui";
import { useT } from "@/i18n/client";
import { cx } from "@/lib/utils/cx";
import { rate } from "./rate";

/** Props of ScoreLine. */
type ScoreLineProps = {
  /** Score name; also the key passed to rate(). */
  label: string;
  /** The name to show, when it differs from the rate() key. */
  name?: string;
  score: number;
  /** Small text under the label. */
  hint?: ReactNode;
  className?: string;
};

/**
 * A single score: label on the left, number and rating word on the right, meter below.
 */
export const ScoreLine = ({ label, name = label, score, hint, className }: ScoreLineProps) => {
  const t = useT("grade");
  const tc = useT("common");
  const r = rate(label, score);
  return (
    <div className={cx(className)}>
      <div className="gap-x-g3 flex flex-wrap items-baseline justify-between">
        <p className="min-w-0">
          {name}
          {hint && <span className="text-muted block text-xs">{hint}</span>}
        </p>
        <p className="gap-g2 flex shrink-0 items-baseline">
          <span className="text-lg font-semibold tabular-nums">{score}</span>
          <span className="sr-only">{t("scoreLine.outOf")}</span>
          <Badge tone={r.tone} className="min-w-[6ch] justify-center">
            {tc(`rating.${r.word}`)}
          </Badge>
        </p>
      </div>
      <Meter
        className="mt-g2"
        value={score}
        tone={r.tone}
        label={t("scores.meter", { label: name })}
      />
    </div>
  );
};
