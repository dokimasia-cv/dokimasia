/**
 * @file src/app/(tools)/page.tsx
 * @desc Home page: the resume checker.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { getTranslations, setRequestLocale } from "next-intl/server";
import { type Faq, FaqList, getFaq, REGION_COUNT } from "@/components/features/home/faq";
import { Workspace } from "@/components/features/workspace/workspace";
import { JsonLd } from "@/components/layout/json-ld";
import { LINK, TermList } from "@/components/ui";
import { SCORE_ROWS } from "@/const/scores";
import { AUTHOR, NAME } from "@/const/site";
import { STUDIES } from "@/data/studies";
import type { Namespace } from "@/i18n/messages";
import { Link } from "@/i18n/navigation";
import { Messages } from "@/i18n/provider";
import { RULES } from "@/lib/grade";
import { ORG_ID, ROUTES, routeMeta, routeText, url } from "@/lib/seo/meta";

export const generateMetadata = async ({ params }: PageProps<"/[locale]">) =>
  routeMeta("home", (await params).locale);

/** Namespaces the workspace and its tabs read in the browser. */
const WORKSPACE_NS = [
  "workspace",
  "grade",
  "editor",
  "rules",
  "letter",
  "portfolio",
  "jobs",
  "compare",
  "review",
  "certs",
] as const satisfies Namespace[];

/** Scores explained under "How it grades"; match needs a job, so it is left out. */
const SCORE_KEYS = SCORE_ROWS.filter((k) => k !== "match");

/**
 * Structured data for the page: the app and its questions.
 * @param description - the page description in its language
 * @param faq - the questions in the page's locale
 * @param browser - the browser requirement line
 */
const ld = (description: string, faq: Faq[], browser: string) => ({
  "@graph": [
    {
      "@type": "WebApplication",
      name: NAME,
      url: url(ROUTES.home.path),
      description,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Any",
      browserRequirements: browser,
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
      license: "https://opensource.org/licenses/MIT",
      publisher: { "@id": ORG_ID },
      author: { "@id": AUTHOR.id },
      creator: { "@id": AUTHOR.id },
    },
    {
      "@type": "FAQPage",
      mainEntity: faq.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.text },
      })),
    },
  ],
});

/**
 * Home: server-rendered intro, the workspace, then how grading works and the FAQ.
 */
const Home = async ({ params }: PageProps<"/[locale]">) => {
  const { locale } = await params;
  setRequestLocale(locale);
  const { description } = await routeText("home", locale);
  const [t, ts, faq] = await Promise.all([
    getTranslations("home"),
    getTranslations("grade.scores"),
    getFaq(),
  ]);
  const scores = SCORE_KEYS.map((k) => ({ name: ts(`${k}.label`), text: ts(`${k}.hint`) }));
  return (
    <>
      <JsonLd data={ld(description, faq, t("ld.browser"))} />
      {/* Server-rendered so search engines see what the page is. Collapses to the heading once a resume is open (globals.css). */}
      <header className="intro">
        <h1 className="max-w-[30ch] font-semibold text-xl tracking-tight sm:text-2xl">
          {t("intro.title")}
        </h1>
        <p className="intro-more mt-g4 max-w-prose text-muted leading-relaxed">
          {t.rich("intro.body", {
            rules: RULES.length,
            regions: REGION_COUNT,
            studies: STUDIES.length,
            link: (chunks) => (
              <Link className={LINK} href="/sources/">
                {chunks}
              </Link>
            ),
          })}
        </p>
      </header>

      <Messages ns={WORKSPACE_NS}>
        <Workspace />
      </Messages>

      <div className="intro-more mt-g7 grid gap-g6 border-line border-t pt-g5 lg:grid-cols-2">
        <section aria-labelledby="how">
          <h2 id="how" className="font-semibold text-base">
            {t("how.title")}
          </h2>
          <TermList rows={scores} grid="grid-cols-[16ch_minmax(0,1fr)]" className="mt-g4" />
          <p className="mt-g4 max-w-prose text-muted leading-relaxed">
            {t.rich("how.body", {
              link: (chunks) => (
                <Link className={LINK} href="/rules/">
                  {chunks}
                </Link>
              ),
            })}
          </p>
        </section>

        <section aria-labelledby="faq">
          <h2 id="faq" className="font-semibold text-base">
            {t("faqTitle")}
          </h2>
          <FaqList faq={faq} />
        </section>
      </div>
    </>
  );
};

export default Home;
