import { isUnder, parentPath } from "@/lib/edit/paths";

// "Take me to this place in the form." Set from the grade tab before the editor mounts, or from inside it.
// Entries on the way open themselves; the editor then scrolls to the field and focuses it.
let target: string | null = null;
const listeners = new Set<() => void>();

export const requestJump = (path: string | undefined) => {
  if (!path) return;
  target = path;
  listeners.forEach((l) => {
    l();
  });
};

export const pendingJump = (): string | null => {
  return target;
};

export const clearJump = () => {
  target = null;
};

export const onJump = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** True when the pending jump lands in or under `path`, so the entry at `path` has to open. */
export const jumpsInto = (path: string) => target !== null && isUnder(target, path);

const FOCUSABLE = "input, textarea, select, button";

// Focuses the control for `path`, or the nearest thing that holds it (its entry, then its section).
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

const pick = (el: HTMLElement) =>
  el.matches(FOCUSABLE)
    ? el
    : (el.querySelector<HTMLElement>("[data-focus]") ??
      el.querySelector<HTMLElement>(FOCUSABLE) ??
      el);

// Focus after the next paint, for a control that an edit is about to create or move. Selectors are tried in
// order; the first that matches wins. Keeps the keyboard somewhere sensible after add, remove, reorder and fix.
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
