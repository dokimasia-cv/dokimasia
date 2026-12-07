/**
 * @file src/components/features/workspace/start.tsx
 * @desc What the workspace shows with no resume open: the feature list and the start panel.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import type { ReactNode } from "react";
import { PasteImport } from "@/components/features/editor/paste-import";
import { Button, LINK, Panel, TermList } from "@/components/ui";
import { FEATURES } from "@/const/features";
import { useT } from "@/i18n/client";
import { Link } from "@/i18n/navigation";
import type { Resume } from "@/lib/resume/types";
import { DropZone } from "./drop-zone";

/** Props of Start. */
type StartProps = {
  busy: boolean;
  onFile: (file: File | undefined) => void;
  onSample: () => void;
  onBlank: () => void;
  onPaste: (resume: Resume) => void;
  /** Upload errors and warnings, rendered under the drop zone. */
  notices: ReactNode;
};

/**
 * Empty state: what the app does on the left, ways to start on the right
 * (upload, sample, blank, paste).
 */
export const Start = ({ busy, onFile, onSample, onBlank, onPaste, notices }: StartProps) => {
  const t = useT("workspace");
  // Feature rows for the TermList, linking those with their own page.
  const rows = FEATURES.map((f) => {
    const name = t.dynamic(`features.${f.id}.name`);
    return {
      name,
      term: f.href ? (
        <Link className={LINK} href={f.href}>
          {name}
        </Link>
      ) : (
        name
      ),
      text: t.dynamic(`features.${f.id}.text`),
    };
  });
  return (
    <div className="grid gap-x-g7 gap-y-g5 py-g4 sm:py-g6 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)]">
      <div className="order-last lg:order-none lg:col-start-1">
        <TermList rows={rows} className="max-w-prose" />
        <p className="mt-g4 max-w-prose text-muted text-xs">
          {t.rich("start.aiNote", {
            link: (chunks) => (
              <Link className={LINK} href="/privacy/">
                {chunks}
              </Link>
            ),
          })}
        </p>
      </div>

      <Panel title={t("start.title")} className="self-start lg:col-start-2 lg:row-start-1">
        <DropZone busy={busy} onFile={onFile} />
        {notices}
        <p className="mt-g4 text-muted text-xs">{t("start.noResume")}</p>
        <div className="mt-g2 flex flex-wrap gap-g2">
          <Button onClick={onSample}>{t("start.sample")}</Button>
          <Button onClick={onBlank}>{t("start.blank")}</Button>
        </div>
        <div className="mt-g4">
          <PasteImport onImport={onPaste} />
        </div>
      </Panel>
    </div>
  );
};
