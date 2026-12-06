/**
 * @file src/components/features/workspace/share-dialog.tsx
 * @desc Inline dialog that explains and copies a resume's share link.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { Button, useToast } from "@/components/ui";

/** Props of ShareDialog. */
type ShareDialogProps = {
  /** null while building, "" when the resume is too long, else the URL. */
  link: string | null;
  onClose: () => void;
};

/** Id of the link field, selected when copying fails. */
const FIELD_ID = "share-link";

/**
 * Says what a share link holds, shows it, and copies it. If the clipboard is
 * refused, the link is selected so it can be copied by hand.
 */
export const ShareDialog = ({ link, onClose }: ShareDialogProps) => {
  const toast = useToast();
  const copy = () => {
    if (!link) return;
    navigator.clipboard.writeText(link).then(
      () => {
        onClose();
        toast("link copied");
      },
      () => {
        (document.getElementById(FIELD_ID) as HTMLInputElement | null)?.select();
        toast("couldn't copy: the link is selected, copy it by hand");
      },
    );
  };
  return (
    <div
      role="dialog"
      aria-label="Share a link"
      className="mt-g3 flex animate-enter flex-wrap items-center gap-x-g4 gap-y-g2 border border-line px-g3 py-g2"
    >
      <p className="min-w-0 flex-1 basis-56 break-words text-sm">
        The link holds the whole resume, compressed after the <code>#</code>. That part of a link
        never reaches a server, so nothing is uploaded or stored. Anyone you give the link to can
        read the resume, the same as sending them the PDF.
      </p>
      {link === "" && (
        <p className="basis-full text-sm">
          This resume is too long to share as a link. Send the JSON instead.
        </p>
      )}
      {link && (
        <input
          id={FIELD_ID}
          readOnly
          value={link}
          onFocus={(e) => e.currentTarget.select()}
          aria-label="Share link"
          className="min-w-0 basis-full border border-line bg-transparent px-g2 py-g1 font-mono text-xs"
        />
      )}
      <div className="flex gap-g2">
        <Button autoFocus onClick={copy} disabled={!link}>
          copy link
        </Button>
        <Button onClick={onClose}>cancel</Button>
      </div>
    </div>
  );
};
