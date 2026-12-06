import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { SCORE_ROWS } from "@/components/scores";
import { LINK } from "@/components/ui";
import { STUDIES } from "@/data/studies";
import { RULES } from "@/lib/grade";
import { REGIONS } from "@/lib/grade/region";
import { BASE } from "@/lib/grade/types";
import { NAME, ORG_ID, pageMeta, REPO, ROUTES, SITE } from "@/lib/seo";
import { App } from "./app";

export const metadata = pageMeta(ROUTES.home);

const REGION_COUNT = Object.keys(REGIONS).length;
const SCORES = SCORE_ROWS.filter((r) => r.key !== "match");

// Plain answers from facts the app and the privacy page already state.
const FAQ: { q: string; a: React.ReactNode; text: string }[] = [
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

const LD = {
  "@graph": [
    {
      "@type": "WebApplication",
      name: NAME,
      url: `${SITE}/`,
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

export default function Home() {
  return (
    <main className="mx-auto max-w-6xl px-g4 pt-g5 pb-g5 sm:pt-g5">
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

      <App />

      <div className="intro-more mt-g7 grid gap-g6 border-line border-t pt-g5 lg:grid-cols-2">
        <section aria-labelledby="how">
          <h2 id="how" className="font-semibold text-base">
            How it grades
          </h2>
          <dl className="mt-g4 border-line border-t">
            {SCORES.map((s) => (
              <div
                key={s.key}
                className="grid grid-cols-[16ch_minmax(0,1fr)] gap-x-g4 border-line border-b py-g3"
              >
                <dt>{s.label}</dt>
                <dd className="text-muted">{s.hint}</dd>
              </div>
            ))}
          </dl>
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
          <dl className="mt-g4 space-y-g4">
            {FAQ.map((f) => (
              <div key={f.q}>
                <dt className="font-medium">{f.q}</dt>
                <dd className="mt-g1 max-w-prose text-muted leading-relaxed">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </main>
  );
}
