/**
 * @file src/app/[locale]/error.tsx
 * @desc Error boundary for pages under a locale. Shows the error message with a retry
 *       button.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { Button } from "@/components/ui";
import messages from "../../../messages/en.json";

/**
 * Error screen for a crash inside a page. Saved resumes live in IndexedDB, so nothing is lost by retrying.
 * @param props - the thrown error and a retry callback
 */
const ErrorPage = ({ error, retry }: { error: unknown; retry: () => void }) => {
  const t = (k: keyof typeof messages.error): string => messages.error[k];
  const detail = error instanceof Error ? error.message : String(error);
  return (
    <div role="alert" className="max-w-prose space-y-g3 py-g6">
      <h2 className="font-semibold text-lg">{t("title")}</h2>
      <p className="text-muted">{t("body")}</p>
      <p className="break-words text-muted text-xs">{detail}</p>
      <Button onClick={retry}>{t("retry")}</Button>
    </div>
  );
};

export default ErrorPage;
