/**
 * @file src/components/ui/meter.tsx
 * @desc Thin bar for a value out of a maximum.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { cx } from "@/lib/utils/cx";
import { clamp } from "@/lib/utils/number";
import { type Tone, toneClass } from "./badge";

/** Props of Meter. */
type MeterProps = {
  value: number;
  /** Full-bar value, default 100. */
  max?: number;
  tone?: Tone;
  /** Accessible name, e.g. "ats score". */
  label: string;
  className?: string;
};

/**
 * Thin bar for a value out of `max`, exposed to assistive tech as a meter.
 */
export const Meter = ({ value, max = 100, tone = "muted", label, className }: MeterProps) => (
  // biome-ignore lint/a11y/useSemanticElements: native <meter> cannot draw the segmented mask fill the same way in every browser.
  <div
    role="meter"
    aria-label={label}
    aria-valuemin={0}
    aria-valuemax={max}
    aria-valuenow={value}
    className={cx("h-2 w-full bg-line/60", className)}
  >
    <div
      className={cx("meter-fill h-full", toneClass(tone))}
      style={{ width: `${clamp((value / max) * 100, 0, 100)}%` }}
    />
  </div>
);
