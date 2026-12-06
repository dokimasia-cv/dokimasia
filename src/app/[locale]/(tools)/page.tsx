/**
 * @file src/app/(tools)/page.tsx
 * @desc Home page: the resume checker.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { setRequestLocale } from "next-intl/server";
import { FAQ, FaqList, REGION_COUNT } from "@/components/features/home/faq";
import { Workspace } from "@/components/features/workspace/workspace";
import { JsonLd } from "@/components/layout/json-ld";
import { LINK, TermList } from "@/components/ui";
import { SCORE_ROWS } from "@/const/scores";
import { NAME, REPO } from "@/const/site";
import { STUDIES } from "@/data/studies";
import { Link } from "@/i18n/navigation";
import { RULES } from "@/lib/grade";
import { REGIONS } from "@/lib/grade/region";
import { BASE } from "@/lib/grade/types";
import { ORG_ID, pageMeta, ROUTES, url } from "@/lib/seo/meta";

export const metadata = pageMeta(ROUTES.home);

/** Scores explained under "How it grades"; match needs a job, so it is left out. */
const SCORES = SCORE_ROWS.filter((r) => r.key !== "match").map((r) => ({
  name: r.label,
  text: r.hint,
}));

const LD = {
  "@graph": [
    {
      "@type": "WebApplication",
      name: NAME,
      url: url(ROUTES.home.path),
      description: ROUTES.home.description,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires JavaScript.",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
      license: "https://opensource.org/licenses/MIT",
      publisher: { "@id": ORG_ID },
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQ.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.text },
      })),
    },
  ],
};

/**
 * Home: server-rendered intro, the workspace, then how grading works and the FAQ.
 */
const Home = async ({ params }: PageProps<"/[locale]">) => {
  setRequestLocale((await params).locale);
  return (
    <>
      <JsonLd data={LD} />
      {/* Server-rendered so search engines see what the page is. Collapses to the heading once a resume is open (globals.css). */}
      <header className="intro">
        <h1 className="max-w-[30ch] font-semibold text-xl tracking-tight sm:text-2xl">
          Free resume checker that runs in your browser
        </h1>
        <p className="intro-more mt-g4 max-w-prose text-muted leading-relaxed">
          Dokimasia grades a PDF or JSON Resume against {RULES.length} public rules, adjusted for{" "}
          {REGION_COUNT} regions, then lets you fix it and export it. It gives five scores and shows
          the line behind every point. Your resume is not uploaded. The weights come from{" "}
          <Link className={LINK} href="/sources/">
            {STUDIES.length} hiring studies
          </Link>
          .
        </p>
      </header>

      <Workspace />

      <div className="intro-more mt-g7 grid gap-g6 border-line border-t pt-g5 lg:grid-cols-2">
        <section aria-labelledby="how">
          <h2 id="how" className="font-semibold text-base">
            How it grades
          </h2>
          <TermList rows={SCORES} grid="grid-cols-[16ch_minmax(0,1fr)]" className="mt-g4" />
          <p className="mt-g4 max-w-prose text-muted leading-relaxed">
            ATS checks the layout: of your PDF when you upload one, otherwise of the PDF Dokimasia
            exports. Flags such as an employment gap are shown but never scored. The{" "}
            <Link className={LINK} href="/rules/">
              full rule list
            </Link>{" "}
            gives every rule, its points and its sources.
          </p>
        </section>

        <section aria-labelledby="faq">
          <h2 id="faq" className="font-semibold text-base">
            Questions
          </h2>
          <FaqList />
        </section>
      </div>
    </>
  );
};

export default Home;
