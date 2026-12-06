/**
 * @file src/hooks/use-reveal-focus.ts
 * @desc Moves focus to an element when it is revealed after the first render.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { useEffect, useRef } from "react";

/**
 * Focus the returned ref when `open` turns true after the first render, so a
 * reveal is announced and the keyboard lands on it. A reload leaves focus alone.
 * @param open - whether the revealed content is showing
 * @returns a ref to put on the revealed element (give it tabIndex={-1})
 */
export const useRevealFocus = <T extends HTMLElement>(open: boolean) => {
  const ref = useRef<T>(null);
  const was = useRef(open);
  useEffect(() => {
    if (open && !was.current) ref.current?.focus();
    was.current = open;
  }, [open]);
  return ref;
};
