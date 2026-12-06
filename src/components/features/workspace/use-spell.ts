/**
 * @file src/components/features/workspace/use-spell.ts
 * @desc Loads the spell checker for a region's spelling variant.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { useEffect, useState } from "react";
import type { SpellCheck } from "@/lib/grade";
import { loadSpell } from "@/lib/grade/spell";

/** Spelling variant the checker loads. */
type Variant = Parameters<typeof loadSpell>[0];

/** What useSpell returns. */
type SpellState = { spell?: SpellCheck; failed: boolean };

/**
 * Load the spell checker for a spelling variant once a resume is open.
 * Switching variant hides the old checker until the new one loads.
 * @param variant - spelling variant, "us" or "gb"
 * @param enabled - load only when true (a resume is open)
 * @returns the checker when loaded, and whether loading failed
 */
export const useSpell = (variant: Variant, enabled: boolean): SpellState => {
  const [loaded, setLoaded] = useState<{ variant: Variant; check: SpellCheck } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    loadSpell(variant)
      .then((check) => {
        if (!live) return;
        setLoaded({ variant, check });
        setFailed(false);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [enabled, variant]);
  return { spell: loaded?.variant === variant ? loaded.check : undefined, failed };
};
