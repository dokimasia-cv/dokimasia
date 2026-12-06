/**
 * @file src/components/ui/badge.tsx
 * @desc Tone colours and the bordered badge.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { ReactNode } from "react";
import { cx } from "@/lib/utils/cx";

/** Colour that backs up a word: never the only cue. */
export type Tone = "good" | "ok" | "bad" | "warn" | "muted";

/** Text colour class per tone. */
const TONE_TEXT: Record<Tone, string> = {
  good: "text-good",
  ok: "text-warn",
  warn: "text-warn",
  bad: "text-bad",
  muted: "text-muted",
};

/** Border colour class per tone. */
const TONE_BORDER: Record<Tone, string> = {
  good: "border-good",
  ok: "border-warn",
  warn: "border-warn",
  bad: "border-bad",
  muted: "border-line",
};

/**
 * Text colour class for a tone.
 * @param tone - the tone
 * @returns a Tailwind text colour class
 */
export const toneClass = (tone: Tone): string => TONE_TEXT[tone];

/** Props of Badge. */
type BadgeProps = { tone?: Tone; className?: string; children: ReactNode; title?: string };

/**
 * Small bordered label. The text carries the meaning; colour only backs it up.
 */
export const Badge = ({ tone = "muted", className, children, title }: BadgeProps) => (
  <span
    title={title}
    className={cx(
      "inline-flex items-center whitespace-nowrap border px-g2 text-xs leading-5",
      TONE_TEXT[tone],
      TONE_BORDER[tone],
      className,
    )}
  >
    {children}
  </span>
);
