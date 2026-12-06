/**
 * @file src/components/ui/field.tsx
 * @desc Form controls: input, select, textarea, and the labelled field wrapper.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { ComponentProps, ReactNode } from "react";
import { cx } from "@/lib/utils/cx";
import { HINT, INPUT, LABEL, SELECT, TEXTAREA } from "./styles";

/**
 * Text input with the shared field look.
 * @param props - native input props
 */
export const Input = ({ className, ...rest }: ComponentProps<"input">) => (
  <input className={cx(INPUT, className)} {...rest} />
);

/**
 * Native select with the shared field look.
 * @param props - native select props
 */
export const Select = ({ className, ...rest }: ComponentProps<"select">) => (
  <select className={cx(SELECT, className)} {...rest} />
);

/**
 * Multi-line text field with the shared field look.
 * @param props - native textarea props
 */
export const Textarea = ({ className, ...rest }: ComponentProps<"textarea">) => (
  <textarea className={cx(TEXTAREA, className)} {...rest} />
);

/** Props of Field. */
type FieldProps = {
  /** Visible label text. */
  label: string;
  /** Help text under the control. */
  hint?: ReactNode;
  className?: string;
  /** The one control the label names. */
  children: ReactNode;
};

/**
 * Visible label above one control. The label wraps the control, so no ids are needed.
 */
export const Field = ({ label, hint, className, children }: FieldProps) => (
  // biome-ignore lint/a11y/noLabelWithoutControl: the control arrives as children, which the rule cannot see.
  <label className={cx("flex min-w-0 flex-col gap-g1", className)}>
    <span className={LABEL}>{label}</span>
    {children}
    {hint && <span className={HINT}>{hint}</span>}
  </label>
);
