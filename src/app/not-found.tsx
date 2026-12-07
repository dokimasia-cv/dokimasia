/**
 * @file src/app/not-found.tsx
 * @desc The 404 page (out/404.html). It sits outside any locale, so it renders in the default one.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { getTranslations } from "next-intl/server";
import { Document } from "@/components/layout/document";
import { LINK } from "@/components/ui/styles";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

/**
 * Says the page is missing and links home.
 */
const NotFound = async () => {
  // An explicit locale, not setRequestLocale: dev renders this page inside other pages'
  // requests, and setting the request locale here would override theirs.
  const locale = routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: "common.notFound" });
  return (
    <Document locale={locale}>
      <main className="mx-auto max-w-6xl space-y-g3 px-g4 py-g6">
        <h1 className="font-semibold text-lg">{t("title")}</h1>
        <p className="text-muted">{t("body")}</p>
        <Link className={LINK} href="/">
          {t("home")}
        </Link>
      </main>
    </Document>
  );
};

export default NotFound;
