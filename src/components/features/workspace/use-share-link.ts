/**
 * @file src/components/features/workspace/use-share-link.ts
 * @desc Builds the share link for a resume while the share dialog is open.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { useEffect, useState } from "react";
import { BASE_PATH } from "@/const/site";
import { usePageLocale } from "@/i18n/navigation";
import type { Resume } from "@/lib/resume/types";

/**
 * The share link for a resume, built when `open` turns true. Safari only lets a
 * click write to the clipboard if nothing was awaited first, and compressing is
 * async, so the link is ready before the copy button is pressed.
 * @param resume - resume to encode
 * @param open - whether the share dialog is open
 * @returns null while building, "" when too long to share, else the URL
 */
export const useShareLink = (resume: Resume | undefined, open: boolean): string | null => {
  const [link, setLink] = useState<string | null>(null);
  const locale = usePageLocale();
  useEffect(() => {
    if (!open || !resume) return;
    setLink(null);
    let live = true;
    import("@/lib/share/link")
      .then(async ({ encodeShare, MAX_SHARE_CHARS }) => {
        const code = await encodeShare(resume);
        if (live)
          setLink(
            code.length > MAX_SHARE_CHARS
              ? ""
              : `${window.location.origin}${BASE_PATH}/${locale}/view/#${code}`,
          );
      })
      .catch(() => live && setLink(""));
    return () => {
      live = false;
    };
  }, [open, resume, locale]);
  return link;
};
