/**
 * @file src/app/(tools)/behavioral/page.tsx
 * @desc Behavioral interview practice page.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BehavioralAbout } from "@/components/features/behavioral/about";
import { Behavioral } from "@/components/features/behavioral/practice";
import { PageIntro } from "@/components/layout/page-intro";
import { Messages } from "@/i18n/provider";
import { ROUTES, routeMeta } from "@/lib/seo/meta";

export const generateMetadata = async ({ params }: PageProps<"/[locale]/behavioral">) =>
  routeMeta("behavioral", (await params).locale);

/**
 * Intro, the practice area, then what the check looks at and its sources.
 */
const BehavioralPage = async ({ params }: PageProps<"/[locale]/behavioral">) => {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "behavioral.page" });
  return (
    <Messages ns={["behavioral", "grade"]}>
      <PageIntro title={t("practiceForBehavioralInterviews")} className="py-g4 sm:py-g5">
        {t("ldquoTellMeAbout")}
      </PageIntro>
      <Behavioral />
      <BehavioralAbout />
    </Messages>
  );
};

export default BehavioralPage;
