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
import { Link } from "@/i18n/navigation";
import type { Resume } from "@/lib/resume/types";
import { DropZone } from "./drop-zone";

/** Feature rows for the TermList, linking those with their own page. */
const FEATURE_ROWS = FEATURES.map((f) => ({
  name: f.name,
  term: f.href ? (
    <Link className={LINK} href={f.href}>
      {f.name}
    </Link>
  ) : (
    f.name
  ),
  text: f.text,
}));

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
export const Start = ({ busy, onFile, onSample, onBlank, onPaste, notices }: StartProps) => (
  <div className="grid gap-x-g7 gap-y-g5 py-g4 sm:py-g6 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)]">
    <div className="order-last lg:order-none lg:col-start-1">
      <TermList rows={FEATURE_ROWS} className="max-w-prose" />
      <p className="mt-g4 max-w-prose text-muted text-xs">
        One exception: the optional AI review sends resume text to a model, and says so before it
        sends anything. See{" "}
        <Link className={LINK} href="/privacy/">
          privacy
        </Link>
        .
      </p>
    </div>

    <Panel title="start" className="self-start lg:col-start-2 lg:row-start-1">
      <DropZone busy={busy} onFile={onFile} />
      {notices}
      <p className="mt-g4 text-muted text-xs">no resume at hand?</p>
      <div className="mt-g2 flex flex-wrap gap-g2">
        <Button onClick={onSample}>try a sample resume</Button>
        <Button onClick={onBlank}>start from scratch</Button>
      </div>
      <div className="mt-g4">
        <PasteImport onImport={onPaste} />
      </div>
    </Panel>
  </div>
);
