"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui";

// A crash inside a page. Saved resumes live in IndexedDB, so nothing is lost by retrying.
const ErrorPage = ({ error, retry }: { error: unknown; retry: () => void }) => {
  const t = useTranslations("error");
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
