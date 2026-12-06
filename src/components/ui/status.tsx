/**
 * @file src/components/ui/status.tsx
 * @desc Loading, empty and error states: spinner, loading line, skeleton, alert, empty note.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { ReactNode } from "react";
import { cx } from "@/lib/utils/cx";
import { ERROR } from "./styles";

/** Props shared by the small text-only states. */
type TextProps = { children: ReactNode; className?: string };

/**
 * Spinning bar with an optional label after it.
 * @param props.label - text next to the spinner
 */
export const Spinner = ({ label }: { label?: string }) => (
  <span className="inline-flex items-center gap-g2">
    <span className="spinner" aria-hidden="true" />
    {label}
  </span>
);

/**
 * Loading line in the terminal idiom: "| loading saved resumes". Announced as a status.
 * @param props.children - what is loading
 */
export const Loading = ({ children, className }: TextProps) => (
  <p role="status" className={cx("text-muted", className)}>
    <Spinner /> {children}
  </p>
);

/**
 * Grey placeholder block shown while content loads. Hidden from screen readers.
 * @param props.className - size classes; defaults to one text line tall
 */
export const Skeleton = ({ className }: { className?: string }) => (
  <div aria-hidden="true" className={cx("skeleton h-4", className)} />
);

/**
 * Error message announced right away. Renders nothing when children is empty,
 * so it can sit in the tree and fill when an error is set.
 * @param props.children - the error text, or a falsy value for none
 */
export const Alert = ({ children, className }: TextProps) => {
  if (!children) return null;
  return (
    <p role="alert" className={cx(ERROR, "flex gap-g2", className)}>
      <span aria-hidden="true">✕</span>
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
};

/**
 * Muted note for an empty list or section.
 * @param props.children - what is missing and what to do
 */
export const Empty = ({ children, className }: TextProps) => (
  <p className={cx("text-muted", className)}>{children}</p>
);
