/**
 * @file src/components/features/home/faq.tsx
 * @desc Home page questions and answers, rendered and as FAQPage structured data. The text is in
 *       messages/<locale>/home.json under "faq".
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { getTranslations } from "next-intl/server";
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

/** The questions in display order, each with where its `<link>` points. */
const FAQ = [
  { id: "uploaded", href: "/privacy/" },
  { id: "score", href: "/rules/" },
  { id: "weights", href: "/sources/" },
  { id: "regions", href: "" },
  { id: "free", href: REPO },
] as const;

/** Numbers the answers mention. */
const VALUES = {
  ...BASE,
  rules: RULES.length,
  studies: STUDIES.length,
  regions: REGION_COUNT,
};

/** One question with its answer as page markup and as plain text for JSON-LD. */
export type Faq = { id: string; q: string; a: ReactNode; text: string };

/**
 * The questions with answers in the page's locale.
 * @returns each question, its rendered answer and its plain answer
 */
export const getFaq = async (): Promise<Faq[]> => {
  const t = await getTranslations("home.faq");
  return FAQ.map(({ id, href }) => ({
    id,
    q: t(`${id}.q`),
    a: t.rich(`${id}.a`, {
      ...VALUES,
      link: (chunks) =>
        href.startsWith("/") ? (
          <Link className={LINK} href={href}>
            {chunks}
          </Link>
        ) : (
          <a className={LINK} href={href}>
            {chunks}
          </a>
        ),
    }),
    text: t.markup(`${id}.a`, { ...VALUES, link: (chunks) => chunks }),
  }));
};

/**
 * The questions as a definition list.
 * @param props.faq - from getFaq
 */
export const FaqList = ({ faq }: { faq: Faq[] }) => (
  <dl className="mt-g4 space-y-g4">
    {faq.map((f) => (
      <div key={f.id}>
        <dt className="font-medium">{f.q}</dt>
        <dd className="mt-g1 max-w-prose text-muted leading-relaxed">{f.a}</dd>
      </div>
    ))}
  </dl>
);
