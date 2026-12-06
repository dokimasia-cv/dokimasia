/**
 * @file src/hooks/use-document-flag.ts
 * @desc Mirrors a boolean as an attribute on the html element, for CSS outside React's tree.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { useEffect } from "react";

/**
 * Set or clear a boolean attribute on <html> while the component is mounted.
 * @param name - attribute name, e.g. "data-has-resume"
 * @param on - whether the attribute is present
 */
export const useDocumentFlag = (name: string, on: boolean): void => {
  useEffect(() => {
    document.documentElement.toggleAttribute(name, on);
    return () => document.documentElement.removeAttribute(name);
  }, [name, on]);
};
