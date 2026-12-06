/**
 * @file src/components/layout/article.tsx
 * @desc Headings for the reading pages, shared with the MDX pages.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { ComponentProps } from "react";
import { cx } from "@/lib/utils/cx";

/**
 * Page title of a reading page.
 * @param props - native h1 props
 */
export const ArticleTitle = ({ className, ...rest }: ComponentProps<"h1">) => (
  <h1 className={cx("font-semibold text-xl tracking-tight", className)} {...rest} />
);

/**
 * Section heading of a reading page.
 * @param props - native h2 props
 */
export const ArticleHeading = ({ className, ...rest }: ComponentProps<"h2">) => (
  <h2 className={cx("mt-g6 font-semibold text-lg", className)} {...rest} />
);
