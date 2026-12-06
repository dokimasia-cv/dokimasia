/**
 * @file src/components/features/workspace/drop-zone.tsx
 * @desc Drag-and-drop and click-to-choose area for the first resume upload.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { useState } from "react";
import { Loading } from "@/components/ui";
import { RESUME_ACCEPT } from "@/const/workspace";
import { cx } from "@/lib/utils/cx";

/** Props of DropZone. */
type DropZoneProps = {
  /** A file is being read. */
  busy: boolean;
  /** Called with the dropped or chosen file. */
  onFile: (file: File | undefined) => void;
};

/**
 * Large dashed target: drop a file on it or click to open the chooser. The
 * input sits inside the label, so keyboard users get one focus stop.
 */
export const DropZone = ({ busy, onFile }: DropZoneProps) => {
  const [drag, setDrag] = useState(false);
  return (
    <label
      className={cx(
        "flex min-h-44 cursor-pointer flex-col items-center justify-center gap-g1 border border-dashed p-g5 text-center transition-colors duration-100 focus-within:outline-2 focus-within:outline-accent focus-within:outline-offset-2",
        drag ? "border-fg border-solid bg-surface" : "border-edge hover:border-fg hover:bg-surface",
      )}
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        onFile(e.dataTransfer.files[0]);
      }}
    >
      <input
        type="file"
        accept={RESUME_ACCEPT}
        className="sr-only"
        disabled={busy}
        onChange={(e) => onFile(e.target.files?.[0])}
      />
      {busy ? (
        <Loading>reading file</Loading>
      ) : drag ? (
        <span>release to grade it</span>
      ) : (
        <>
          <span aria-hidden="true" className="text-lg text-muted">
            ↓
          </span>
          <span>drop your resume here</span>
          <span className="text-muted">or click to choose a file</span>
          <span className="mt-g2 text-muted text-xs">
            .pdf, a LinkedIn profile PDF, or .json (JSON Resume)
          </span>
        </>
      )}
    </label>
  );
};
