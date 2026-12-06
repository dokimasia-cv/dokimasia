/**
 * @file src/components/ui/button.tsx
 * @desc Button and the file-chooser button, in five variants.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { ComponentProps, ReactNode } from "react";
import { cx } from "@/lib/utils/cx";
import { Spinner } from "./status";
import { BUTTON, BUTTON_DANGER, BUTTON_GHOST, BUTTON_PRIMARY, BUTTON_SMALL } from "./styles";

/** Visual weight of a button. */
export type Variant = "default" | "primary" | "ghost" | "danger" | "small";

/** Class string for each variant. */
const VARIANTS: Record<Variant, string> = {
  default: BUTTON,
  primary: BUTTON_PRIMARY,
  ghost: BUTTON_GHOST,
  danger: BUTTON_DANGER,
  small: BUTTON_SMALL,
};

/** Props of Button: a native button plus a variant and a busy flag. */
type ButtonProps = ComponentProps<"button"> & { variant?: Variant; busy?: boolean };

/**
 * Button with type="button" by default. While busy it shows a spinner and is disabled.
 * @param props.variant - visual weight, default "default"
 * @param props.busy - an action is running
 */
export const Button = ({
  variant = "default",
  busy,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: ButtonProps) => (
  <button
    type={type}
    className={cx(VARIANTS[variant], className)}
    disabled={disabled || busy}
    aria-busy={busy || undefined}
    {...rest}
  >
    {busy && <Spinner />}
    {children}
  </button>
);

/** Props of FileButton. */
type FileButtonProps = {
  /** File types the chooser offers, as for the input's accept attribute. */
  accept: string;
  /** Called with the chosen file, or undefined when the dialog is cancelled. */
  onFile: (file: File | undefined) => void;
  busy?: boolean;
  variant?: Variant;
  className?: string;
  children: ReactNode;
};

/**
 * Button that opens the file chooser. The input sits inside the label, so the
 * whole control is one focus stop. Choosing the same file twice fires twice.
 */
export const FileButton = ({
  accept,
  onFile,
  busy,
  variant = "default",
  className,
  children,
}: FileButtonProps) => (
  <label
    className={cx(
      VARIANTS[variant],
      "focus-within:outline-2 focus-within:outline-accent focus-within:outline-offset-2",
      busy && "pointer-events-none opacity-45",
      className,
    )}
  >
    <input
      type="file"
      accept={accept}
      className="sr-only"
      disabled={busy}
      onChange={(e) => {
        onFile(e.target.files?.[0]);
        e.target.value = "";
      }}
    />
    {busy && <Spinner />}
    {children}
  </label>
);
