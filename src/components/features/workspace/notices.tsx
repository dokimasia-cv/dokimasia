/**
 * @file src/components/features/workspace/notices.tsx
 * @desc Messages under the upload: read errors, failed saves and PDF parse warnings.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { Alert } from "@/components/ui";
import { useT } from "@/i18n/client";
import type { Msg } from "@/i18n/msg";

/** Props of Notices. */
type NoticesProps = {
  /** Last upload error, or "". */
  error: string;
  /** The browser refused to save. */
  saveError: boolean;
  /** Signs the uploaded PDF was misread. */
  issues: Msg[];
};

/**
 * Upload error, failed-save warning and the list of PDF parse issues. Each part
 * renders only when it has something to say.
 */
export const Notices = ({ error, saveError, issues }: NoticesProps) => {
  const t = useT("workspace", "notices");
  const tw = useT("workspace");
  return (
    <>
      <Alert className="mt-g3">{error}</Alert>
      <Alert className="mt-g3">{saveError && t("saveError")}</Alert>
      {issues.length > 0 && (
        <div role="status" className="mt-g3 border border-warn px-g3 py-g2">
          <p>{t("misread")}</p>
          <ul className="mt-g1 list-disc pl-g4 text-muted text-sm">
            {issues.map((i) => (
              <li key={i.key}>{tw.msg(i)}</li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
};
