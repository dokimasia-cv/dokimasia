/**
 * @file src/components/ui/panel.tsx
 * @desc Bordered section with its title set into the top edge: "┌ title".
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { ReactNode } from "react";
import { cx } from "@/lib/utils/cx";

/** Props of Panel. */
type PanelProps = {
  title: string;
  children: ReactNode;
  className?: string;
  /** Sits on the top edge at the right, for a count or a small control. */
  aside?: ReactNode;
};

/**
 * Bordered section with its title set into the top edge.
 */
export const Panel = ({ title, children, className, aside }: PanelProps) => (
  <section className={cx("relative min-w-0 border border-line px-g4 pt-g5 pb-g4", className)}>
    <h2 className="absolute -top-3 left-3 bg-bg px-g1 text-muted leading-6">
      <span aria-hidden="true">┌ </span>
      {title}
    </h2>
    {aside && (
      <div className="absolute -top-3 right-3 bg-bg px-g1 text-muted leading-6">{aside}</div>
    )}
    {children}
  </section>
);
