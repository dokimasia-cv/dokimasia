/**
 * @file src/components/features/workspace/use-export-layout.ts
 * @desc Layout facts of the PDF the editor would export, refreshed after a pause in editing.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { useEffect, useState } from "react";
import { EXPORT_LAYOUT_DELAY_MS } from "@/const/workspace";
import type { LayoutFacts } from "@/lib/grade";
import type { Resume } from "@/lib/resume/types";

/** Result of one export, tagged with the resume it came from. */
type Exported = { id: string; layout?: LayoutFacts; failed?: boolean };

/** What useExportLayout returns. */
type ExportLayout = { layout?: LayoutFacts; failed: boolean };

/**
 * Grade the layout of the exported PDF when there is no uploaded PDF to grade.
 * Keyed by record id, so switching resumes never shows one with another's export.
 * @param resume - the open resume
 * @param recordId - its saved record id
 * @param skip - true when an uploaded PDF's layout is used instead
 * @returns the export's layout, and whether exporting failed
 */
export const useExportLayout = (
  resume: Resume | undefined,
  recordId: string | undefined,
  skip: boolean,
): ExportLayout => {
  const [exported, setExported] = useState<Exported | null>(null);
  useEffect(() => {
    if (!resume || !recordId || skip) return;
    let live = true;
    const timer = setTimeout(async () => {
      try {
        const [{ exportLayout }, { tidy }] = await Promise.all([
          import("@/lib/pdf/export-layout"),
          import("@/components/features/editor/form"),
        ]);
        const layout = await exportLayout(tidy(resume));
        if (live) setExported({ id: recordId, layout });
      } catch {
        // The ATS score stays n/a, and says why.
        if (live) setExported({ id: recordId, failed: true });
      }
    }, EXPORT_LAYOUT_DELAY_MS);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [resume, recordId, skip]);
  const mine = exported?.id === recordId ? exported : null;
  return { layout: mine?.layout, failed: Boolean(mine?.failed) };
};
