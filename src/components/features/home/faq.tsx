/**
 * @file src/components/features/home/faq.tsx
 * @desc Home page questions and answers, rendered and as FAQPage structured data.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { ReactNode } from "react";
import { LINK } from "@/components/ui";
import { REPO } from "@/const/site";
import { STUDIES } from "@/data/studies";
import { Link } from "@/i18n/navigation";
import { RULES } from "@/lib/grade";
import { REGIONS } from "@/lib/grade/region";
import { BASE } from "@/lib/grade/types";

/** Number of grading regions. */
export const REGION_COUNT = Object.keys(REGIONS).length;

/** One question: `a` is shown on the page, `text` is the same answer as plain text for JSON-LD. */
type Faq = { q: string; a: ReactNode; text: string };

/** Plain answers from facts the app and the privacy page already state. */
export const FAQ: Faq[] = [
  {
    q: "Is my resume uploaded?",
    text: "No. The file is read, graded, edited and exported in your browser and saved only in its storage. The one exception is the optional AI review, which says what it sends before it sends anything.",
    a: (
      <>
        No. The file is read, graded, edited and exported in your browser and saved only in its
        storage. The one exception is the optional AI review, which says what it sends before it
        sends anything. See{" "}
        <Link className={LINK} href="/privacy/">
          privacy
        </Link>
        .
      </>
    ),
  },
  {
    q: "How is the score calculated?",
    text: `Each score starts from a fixed base (ATS ${BASE.ats}, professionalism ${BASE.professionalism}, personality ${BASE.personality}, hirability ${BASE.hirability}, LARP ${BASE.larp}). Each of the ${RULES.length} rules that fires adds or takes away points, and the total is kept between 0 and 100. Personality is then rescaled so a flawless resume or CV reaches 100. Every finding shows the line that caused it.`,
    a: (
      <>
        Each score starts from a fixed base (ATS {BASE.ats}, professionalism {BASE.professionalism},
        personality {BASE.personality}, hirability {BASE.hirability}, LARP {BASE.larp}). Each of the{" "}
        {RULES.length} rules that fires adds or takes away points, and the total is kept between 0
        and 100. Personality is then rescaled so a flawless resume or CV reaches 100. Every finding
        shows the line that caused it. The{" "}
        <Link className={LINK} href="/rules/">
          rule list
        </Link>{" "}
        has every point value.
      </>
    ),
  },
  {
    q: "Where do the weights come from?",
    text: `From ${STUDIES.length} peer-reviewed hiring studies, each with a checked DOI. Most of them studied entry-level clerical, sales or graduate jobs, not software roles, so the sources page says who each one looked at.`,
    a: (
      <>
        From {STUDIES.length} peer-reviewed hiring studies, each with a checked DOI. Most of them
        studied entry-level clerical, sales or graduate jobs, not software roles, so the{" "}
        <Link className={LINK} href="/sources/">
          sources page
        </Link>{" "}
        says who each one looked at.
      </>
    ),
  },
  {
    q: "Does it work for CVs and other countries?",
    text: `Yes. Pick one of ${REGION_COUNT} regions and resume or CV. The region changes the rules on photos, page count, date format, spelling and personal details such as birth date.`,
    a: (
      <>
        Yes. Pick one of {REGION_COUNT} regions and resume or CV. The region changes the rules on
        photos, page count, date format, spelling and personal details such as birth date.
      </>
    ),
  },
  {
    q: "Is it free?",
    text: "Yes. No account, no paid tier. The code is open source under the MIT licence.",
    a: (
      <>
        Yes. No account, no paid tier. The code is open source under the MIT licence{" "}
        <a className={LINK} href={REPO}>
          on GitHub
        </a>
        .
      </>
    ),
  },
];

/**
 * The questions as a definition list.
 */
export const FaqList = () => (
  <dl className="mt-g4 space-y-g4">
    {FAQ.map((f) => (
      <div key={f.q}>
        <dt className="font-medium">{f.q}</dt>
        <dd className="mt-g1 max-w-prose text-muted leading-relaxed">{f.a}</dd>
      </div>
    ))}
  </dl>
);
