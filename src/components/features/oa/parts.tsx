/**
 * @file src/components/features/oa/parts.tsx
 * @desc Small pieces shared by the take-home steps.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
// Pieces only the take-home pages use: the step heading and the locked and revealed marks.
import type { ReactNode } from "react";
import { Badge } from "@/components/ui";
import type { Attempt, Brief } from "@/lib/oa/types";
import { cx } from "@/lib/utils/cx";

export type StageProps = {
  brief: Brief;
  attempt: Attempt;
  update: (patch: Partial<Attempt>) => void;
};

/**
 * Format a number of hours.
 * @param n - hours
 * @returns the number rounded to two places with "h"
 */
export const hours = (n: number) => `${+n.toFixed(2)} h`;
// A reveal region: focusable so it can take focus when it opens, without a ring on mouse use.
export const REGION = "animate-enter";

/**
 * Renders the heading at the top of every step. The tab panel around it takes focus on a step
 * change.
 * @param props - the step number, total, title and any extra content
 */
export const StepHead = ({
  n,
  total,
  title,
  children,
}: {
  n: number;
  total: number;
  title: string;
  children?: ReactNode;
}) => {
  return (
    <div className="mb-g5">
      <h2 className="font-semibold">
        <span className="font-normal text-muted">
          step {n} of {total} ·{" "}
        </span>
        {title}
      </h2>
      {children && <p className="mt-g2 max-w-prose text-muted leading-relaxed">{children}</p>}
    </div>
  );
};

/**
 * Renders what stands in for a reveal until the user has committed an answer.
 * @param props - the content and a class name
 */
export const Locked = ({ children, className }: { children: ReactNode; className?: string }) => {
  return (
    <div
      className={cx(
        "flex flex-wrap items-baseline gap-x-g3 gap-y-g1 border border-edge border-dashed px-g3 py-g2 text-muted",
        className,
      )}
    >
      <Badge>locked</Badge>
      <span className="min-w-0 flex-1 basis-48">{children}</span>
    </div>
  );
};

/**
 * Renders a marker for content that has been revealed.
 * @param props - the content
 */
export const RevealedMark = ({ children }: { children: ReactNode }) => {
  return (
    <p className="flex flex-wrap items-center gap-x-g2 gap-y-g1 text-muted text-xs">
      <Badge tone="good">revealed</Badge>
      {children}
    </p>
  );
};
