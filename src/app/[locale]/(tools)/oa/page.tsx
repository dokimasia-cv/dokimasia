/**
 * @file src/app/(tools)/oa/page.tsx
 * @desc OA practice landing page: what a session is, and the list of briefs.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { BriefList } from "@/components/features/oa/brief-list";
import { SessionSteps } from "@/components/features/oa/session-steps";
import { PageIntro } from "@/components/layout/page-intro";
import { TermList } from "@/components/ui";
import { OA_RULES } from "@/const/oa";
import { BRIEFS, cardOf } from "@/lib/oa/briefs";
import { pageMeta, ROUTES } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta(ROUTES.oa);

/**
 * The steps panel sits beside the intro on wide screens and after the briefs on narrow ones.
 */
const OaPage = async ({ params }: PageProps<"/[locale]/oa">) => {
  setRequestLocale((await params).locale);
  return (
    <>
      <div className="grid gap-x-g7 gap-y-g5 py-g4 sm:py-g6 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)]">
        <div>
          <PageIntro title="Practice for take-home assessments." titleWidth="max-w-[24ch]">
            Pick a brief, or paste your own. You commit to your decisions in writing and justify
            them. Then the app shows the trade-offs and the questions an interviewer would ask next.
          </PageIntro>
          <TermList
            rows={OA_RULES}
            grid="sm:grid-cols-[14ch_minmax(0,1fr)]"
            className="mt-g5 max-w-prose"
          />
        </div>
        <div className="hidden self-start lg:block">
          <SessionSteps />
        </div>
      </div>
      <BriefList briefs={BRIEFS.map(cardOf)} />
      <div className="mt-g5 lg:hidden">
        <SessionSteps />
      </div>
    </>
  );
};

export default OaPage;
