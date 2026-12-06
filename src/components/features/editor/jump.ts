/**
 * @file src/components/features/editor/jump.ts
 * @desc Jump to a place in the form. The grade tab sets a target before the editor mounts, or the
 *       editor sets one itself, and the matching entries open and take focus.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { isUnder, parentPath } from "@/lib/edit/paths";

// "Take me to this place in the form." Set from the grade tab before the editor mounts, or from inside it.
// Entries on the way open themselves; the editor then scrolls to the field and focuses it.
let target: string | null = null;
const listeners = new Set<() => void>();

/**
 * Set the pending jump target and tell every listener.
 * @param path - resume path to jump to, ignored when empty
 */
export const requestJump = (path: string | undefined) => {
  if (!path) return;
  target = path;
  listeners.forEach((l) => {
    l();
  });
};

/**
 * Read the pending jump target.
 * @returns the path, or null when there is none
 */
export const pendingJump = (): string | null => {
  return target;
};

/**
 * Clear the pending jump target once the editor has used it.
 */
export const clearJump = () => {
  target = null;
};

/**
 * Subscribe to jump requests.
 * @param listener - called whenever a jump is requested
 * @returns a function that removes the subscription
 */
export const onJump = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** True when the pending jump lands in or under `path`, so the entry at `path` has to open. */
export const jumpsInto = (path: string) => target !== null && isUnder(target, path);

const FOCUSABLE = "input, textarea, select, button";

/**
 * Focus the control for a path, or the nearest thing that holds it (its entry, then its section).
 * @param root - element to search in
 * @param path - resume path of the control
 * @param scroll - whether to scroll it into the centre
 * @returns true when something was focused
 */
export const focusPath = (root: ParentNode, path: string, scroll = true): boolean => {
  for (let p = path; p; p = parentPath(p)) {
    const el = root.querySelector<HTMLElement>(`[data-path="${CSS.escape(p)}"]`);
    if (!el) continue;
    const to = pick(el);
    if (scroll) el.scrollIntoView({ block: "center" });
    to.focus({ preventScroll: scroll });
    return true;
  }
  return false;
};

/**
 * Choose what to focus inside an element: itself, a marked child, or the first focusable child.
 * @param el - the element found for a path
 * @returns the element to focus
 */
const pick = (el: HTMLElement) =>
  el.matches(FOCUSABLE)
    ? el
    : (el.querySelector<HTMLElement>("[data-focus]") ??
      el.querySelector<HTMLElement>(FOCUSABLE) ??
      el);

/**
 * Focus after the next paint, for a control that an edit is about to create or move. Selectors are
 * tried in order and the first match wins. Keeps the keyboard somewhere sensible after add, remove,
 * reorder and fix.
 * @param selectors - CSS selectors in order of preference
 * @param caret - text position to put the caret at
 * @param tries - frames to keep trying
 */
export const focusSoon = (selectors: string[], caret?: number, tries = 4) => {
  requestAnimationFrame(() => {
    for (const s of selectors) {
      const el = document.querySelector<HTMLElement>(s);
      if (!el) continue;
      const to = pick(el);
      to.focus();
      if (caret !== undefined && to instanceof HTMLTextAreaElement)
        to.setSelectionRange(caret, caret);
      return;
    }
    if (tries > 1) focusSoon(selectors, caret, tries - 1);
  });
};
