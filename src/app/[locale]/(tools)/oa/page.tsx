/**
 * @file src/app/(tools)/oa/page.tsx
 * @desc OA practice landing page: what a session is, and the list of briefs.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BriefList } from "@/components/features/oa/brief-list";
import { SessionSteps } from "@/components/features/oa/session-steps";
import { PageIntro } from "@/components/layout/page-intro";
import { TermList } from "@/components/ui";
import { OA_RULES } from "@/const/oa";
import { Messages } from "@/i18n/provider";
import { cardOf, loadBriefs } from "@/lib/oa/briefs";
import { ROUTES, routeMeta } from "@/lib/seo/meta";

export const generateMetadata = async ({ params }: PageProps<"/[locale]/oa">) =>
  routeMeta("oa", (await params).locale);

/**
 * The steps panel sits beside the intro on wide screens and after the briefs on narrow ones.
 */
const OaPage = async ({ params }: PageProps<"/[locale]/oa">) => {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, to] = await Promise.all([
    getTranslations({ locale, namespace: "oa.page" }),
    getTranslations({ locale, namespace: "oa.rules" }),
  ]);
  return (
    <Messages ns={["oa"]}>
      <div className="grid gap-x-g7 gap-y-g5 py-g4 sm:py-g6 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)]">
        <div>
          <PageIntro title={t("practiceForTakeHome")} titleWidth="max-w-[24ch]">
            {t("pickABriefOr")}
          </PageIntro>
          <TermList
            rows={OA_RULES.map((id) => ({ name: to(`${id}.name`), text: to(`${id}.text`) }))}
            grid="sm:grid-cols-[14ch_minmax(0,1fr)]"
            className="mt-g5 max-w-prose"
          />
        </div>
        <div className="hidden self-start lg:block">
          <SessionSteps />
        </div>
      </div>
      <BriefList briefs={(await loadBriefs(locale)).map(cardOf)} />
      <div className="mt-g5 lg:hidden">
        <SessionSteps />
      </div>
    </Messages>
  );
};

export default OaPage;
