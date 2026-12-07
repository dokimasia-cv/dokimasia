/**
 * @file src/app/global-error.tsx
 * @desc Error boundary for the root layout itself, so it renders its own html and body.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import "./globals.css";
import { format } from "@/i18n/icu";
import en from "../../messages/en/common.json";

/**
 * Error screen for a crash in the root layout. Kept plain because the layout's header, fonts and
 * translations are not available here, so it reads the English messages directly.
 * @param props - the thrown error and a retry callback
 */
const GlobalError = ({ error, retry }: { error: unknown; retry: () => void }) => {
  const detail = error instanceof Error ? error.message : String(error);
  const t = (k: "globalTitle" | "body" | "retry") => format(en.error[k]);
  return (
    <html lang="en">
      <body className="mx-auto max-w-prose space-y-g3 p-g5">
        <h1 className="font-semibold text-lg">{t("globalTitle")}</h1>
        <p>{t("body")}</p>
        <p className="break-words text-xs">{detail}</p>
        <button type="button" className="border px-g3 py-g1" onClick={retry}>
          {t("retry")}
        </button>
      </body>
    </html>
  );
};

export default GlobalError;
