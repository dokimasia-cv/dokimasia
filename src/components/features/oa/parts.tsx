// Pieces only the take-home pages use: the step heading and the locked and revealed marks.
import type { ReactNode } from "react";
import { Badge } from "@/components/ui";
import { cx } from "@/lib/utils/cx";

// Heading at the top of every step. The tab panel around it takes focus on a step change.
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

// What stands in for a reveal until the user has committed an answer.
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

export const RevealedMark = ({ children }: { children: ReactNode }) => {
  return (
    <p className="flex flex-wrap items-center gap-x-g2 gap-y-g1 text-muted text-xs">
      <Badge tone="good">revealed</Badge>
      {children}
    </p>
  );
};
