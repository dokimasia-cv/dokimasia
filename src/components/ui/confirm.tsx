/**
 * @file src/components/ui/confirm.tsx
 * @desc Inline confirmation strip for destructive or overwriting actions.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { ReactNode } from "react";
import { useT } from "@/i18n/client";
import { cx } from "@/lib/utils/cx";
import { Button } from "./button";

/** Props of Confirm. */
type ConfirmProps = {
  /** Accessible name of the dialog, e.g. "Confirm delete". */
  label: string;
  /** Text of the confirm button. */
  action: string;
  onConfirm: () => void;
  onCancel: () => void;
  /** "danger" deletes something; "warn" overwrites it. */
  tone?: "danger" | "warn";
  className?: string;
  /** The question. */
  children: ReactNode;
};

/**
 * Inline confirmation: a question, the action and cancel. Focus lands on the
 * action; Escape cancels.
 */
export const Confirm = ({
  label,
  action,
  onConfirm,
  onCancel,
  tone = "danger",
  className,
  children,
}: ConfirmProps) => {
  const t = useT("common");
  return (
    <div
      role="alertdialog"
      aria-label={label}
      className={cx(
        "flex animate-enter flex-wrap items-center gap-x-g4 gap-y-g2 border px-g3 py-g2",
        tone === "danger" ? "border-bad" : "border-warn",
        className,
      )}
      onKeyDown={(e) => {
        if (e.key === "Escape") onCancel();
      }}
    >
      <p className="min-w-0 flex-1 basis-56 break-words">{children}</p>
      <div className="flex gap-g2">
        <Button variant={tone === "danger" ? "danger" : "default"} autoFocus onClick={onConfirm}>
          {action}
        </Button>
        <Button onClick={onCancel}>{t("actions.cancel")}</Button>
      </div>
    </div>
  );
};
