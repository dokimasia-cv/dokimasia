/**
 * @file src/components/layout/page-intro.tsx
 * @desc Heading and lead paragraph at the top of a tool page.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { ReactNode } from "react";
import { cx } from "@/lib/utils/cx";

/** Props of PageIntro. */
type PageIntroProps = {
  title: ReactNode;
  /** Max-width class for the heading, so it wraps where it reads well. */
  titleWidth?: string;
  /** Lead paragraph. */
  children?: ReactNode;
  className?: string;
};

/**
 * The page's h1 and a muted lead paragraph.
 */
export const PageIntro = ({
  title,
  titleWidth = "max-w-[28ch]",
  children,
  className,
}: PageIntroProps) => (
  <div className={className}>
    <h1 className={cx(titleWidth, "font-semibold text-xl tracking-tight sm:text-2xl")}>{title}</h1>
    {children && <p className="mt-g4 max-w-prose text-muted leading-relaxed">{children}</p>}
  </div>
);
