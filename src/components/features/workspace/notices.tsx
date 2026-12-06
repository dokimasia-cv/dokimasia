/**
 * @file src/components/features/workspace/notices.tsx
 * @desc Messages under the upload: read errors, failed saves and PDF parse warnings.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { Alert } from "@/components/ui";

/** Props of Notices. */
type NoticesProps = {
  /** Last upload error, or "". */
  error: string;
  /** The browser refused to save. */
  saveError: boolean;
  /** Signs the uploaded PDF was misread. */
  issues: string[];
};

/**
 * Upload error, failed-save warning and the list of PDF parse issues. Each part
 * renders only when it has something to say.
 */
export const Notices = ({ error, saveError, issues }: NoticesProps) => (
  <>
    <Alert className="mt-g3">{error}</Alert>
    <Alert className="mt-g3">
      {saveError && (
        <>
          Couldn&apos;t save to this browser, so recent changes may be lost when you close the tab.
          Download the JSON from the edit tab to keep them.
        </>
      )}
    </Alert>
    {issues.length > 0 && (
      <div role="status" className="mt-g3 border border-warn px-g3 py-g2">
        <p>
          This PDF may not have been read correctly, so the scores may be off. Check it on the edit
          tab.
        </p>
        <ul className="mt-g1 list-disc pl-g4 text-muted text-sm">
          {issues.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      </div>
    )}
  </>
);
