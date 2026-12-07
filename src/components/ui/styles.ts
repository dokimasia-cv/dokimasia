/**
 * @file src/components/ui/styles.ts
 * @desc Class-name constants for primitives, for places that need the look on their own element.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

/** Controls are 40px tall on touch screens and 32px from the sm breakpoint. */
const CONTROL = "min-h-10 sm:min-h-8";
/** Fixed field height, so a select and an input in one row line up in every browser. */
const FIELD_H = "h-10 sm:h-8";
/** Layout every button variant shares. A label too long for the row wraps (longer languages). */
const BUTTON_BASE = `inline-flex ${CONTROL} cursor-pointer select-none items-center justify-center gap-g2 max-w-full text-center text-sm disabled:cursor-not-allowed disabled:opacity-45`;

/** Default bordered button. */
export const BUTTON = `${BUTTON_BASE} border border-edge bg-bg px-g3 text-fg transition-colors duration-100 hover:border-fg hover:bg-surface active:bg-line aria-disabled:cursor-not-allowed aria-disabled:opacity-45`;
/** Filled button for the main action. */
export const BUTTON_PRIMARY = `${BUTTON_BASE} border border-fg bg-fg px-g3 text-bg transition-opacity duration-100 hover:opacity-85`;
/** Borderless button for low-weight actions. */
export const BUTTON_GHOST = `${BUTTON_BASE} border border-transparent px-g2 text-muted transition-colors duration-100 hover:border-line hover:text-fg`;
/** Red button for destructive actions. */
export const BUTTON_DANGER = `${BUTTON_BASE} border border-bad bg-bg px-g3 text-bad transition-colors duration-100 hover:bg-bad hover:text-bg`;
/** Compact button, still 40px on touch screens. */
export const BUTTON_SMALL =
  "inline-flex min-h-10 min-w-10 cursor-pointer select-none items-center justify-center gap-g1 max-w-full text-center border border-edge bg-bg px-g2 text-xs text-fg transition-colors duration-100 hover:border-fg hover:bg-surface disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-6 sm:min-w-0";
/** Text input. 16px text on touch screens stops iOS zooming into focused fields. */
export const INPUT = `${CONTROL} ${FIELD_H} w-full min-w-0 border border-edge bg-field px-g2 text-base text-fg placeholder:text-muted hover:border-fg sm:text-sm`;
/** Native select with the custom arrow from globals.css. */
export const SELECT = `select ${CONTROL} ${FIELD_H} min-w-0 max-w-full cursor-pointer appearance-none rounded-none border border-edge bg-field pl-g2 pr-g5 text-base text-fg hover:border-fg sm:text-sm`;
/** Multi-line text field. */
export const TEXTAREA =
  "w-full min-w-0 border border-edge bg-field p-g2 text-base leading-relaxed text-fg placeholder:text-muted hover:border-fg sm:text-sm";
/** Small label above a control. */
export const LABEL = "text-xs text-muted";
/** Help text under a control. */
export const HINT = "max-w-prose text-xs text-muted";
/** Inline text link. */
export const LINK = "text-accent underline decoration-1 underline-offset-2 hover:decoration-2";
/** Quiet link: underlined, in the surrounding text colour. */
export const LINK_QUIET = "underline underline-offset-2";
/** Error box. */
export const ERROR = "border border-bad bg-bad/10 px-g3 py-g2 text-bad";
/** One row of a Menu. */
export const MENU_ITEM =
  "flex min-h-10 w-full cursor-pointer items-center gap-g2 px-g3 text-left text-sm hover:bg-surface disabled:opacity-45";
/** Native checkbox or radio, tinted to the text colour. */
export const BOX =
  "mt-g1 size-4 shrink-0 cursor-pointer accent-[var(--fg)] disabled:cursor-not-allowed sm:mt-0.5";
