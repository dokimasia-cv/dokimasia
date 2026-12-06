/**
 * @file src/app/(tools)/behavioral/page.tsx
 * @desc Behavioral interview practice page.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { BehavioralAbout } from "@/components/features/behavioral/about";
import { Behavioral } from "@/components/features/behavioral/practice";
import { PageIntro } from "@/components/layout/page-intro";
import { pageMeta, ROUTES } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta(ROUTES.behavioral);

/**
 * Intro, the practice area, then what the check looks at and its sources.
 */
const BehavioralPage = async ({ params }: PageProps<"/[locale]/behavioral">) => {
  setRequestLocale((await params).locale);
  return (
    <>
      <PageIntro title="Practice for behavioral interviews." className="py-g4 sm:py-g5">
        &ldquo;Tell me about a time&hellip;&rdquo; questions as software companies ask them. Build a
        few stories from your resume once, answer out loud against a timer, then type it and check
        it. After the check you get the follow-ups an interviewer would ask. Practice with feedback
        raises scores in structured interviews. Nothing leaves your browser.
      </PageIntro>
      <Behavioral />
      <BehavioralAbout />
    </>
  );
};

export default BehavioralPage;
