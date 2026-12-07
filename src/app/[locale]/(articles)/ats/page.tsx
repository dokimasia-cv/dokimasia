/**
 * @file src/app/[locale]/(articles)/ats/page.tsx
 * @desc The /ats article: what an applicant tracking system does with a resume, which
 *       systems employers use, and which job boards the listing snapshot comes from. Read at
 *       build time.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { readFileSync } from "node:fs";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArticleHeading, ArticleTitle } from "@/components/layout/article";
import { JsonLd } from "@/components/layout/json-ld";
import { Link } from "@/i18n/navigation";
import type { JobListing } from "@/lib/jobs/types";
import { lastModified } from "@/lib/seo/lastmod";
import { ORG_ID, ROUTES, routeMeta, routeText, url } from "@/lib/seo/meta";

export const generateMetadata = async ({ params }: PageProps<"/[locale]/ats">) =>
  routeMeta("ats", (await params).locale);

const UPDATED = lastModified(ROUTES.ats.source);
const A = "underline underline-offset-2";

// Which board each company in the job snapshot posts through. Read at build time.
const LISTINGS: JobListing[] = JSON.parse(readFileSync("public/data/listings.json", "utf8"));
const companiesByBoard: Record<string, Set<string>> = {};
for (const j of LISTINGS) (companiesByBoard[j.source] ??= new Set()).add(j.company);
const BOARDS = Object.entries(companiesByBoard).sort((a, b) => b[1].size - a[1].size);
const SNAPSHOT = LISTINGS.map((j) => j.fetchedAt)
  .filter(Boolean)
  .sort()
  .at(-1);

// What each system is like is under "system" in ats.json, keyed by id.
const SYSTEMS = [
  { id: "workday", name: "Workday Recruiting" },
  { id: "successfactors", name: "SAP SuccessFactors" },
  { id: "taleo", name: "Oracle Taleo / Oracle Recruiting" },
  { id: "icims", name: "iCIMS" },
  { id: "greenhouse", name: "Greenhouse" },
  { id: "lever", name: "Lever" },
  { id: "ashby", name: "Ashby" },
] as const;

const SOURCES = [
  {
    id: "jobscan",
    href: "https://www.jobscan.co/blog/fortune-500-use-applicant-tracking-systems/",
  },
  { id: "enhancv", href: "https://enhancv.com/blog/does-ats-reject-resumes/" },
  { id: "textkernel", href: "https://textkernel.com/sovren" },
  { id: "wikipedia", href: "https://en.wikipedia.org/wiki/R%C3%A9sum%C3%A9_parsing" },
] as const;

const FILTERS = ["knockout", "volume", "search"] as const;
const FAILURES = ["columns", "header", "images", "sections", "dates"] as const;
const TODO = ["column", "words", "read", "knockout", "early"] as const;

/**
 * Article JSON-LD for search engines.
 * @param description - the page description in its language
 * @param headline - the title in the page's language
 * @returns the structured data
 */
const ld = (description: string, headline: string) => ({
  "@type": "Article",
  headline,
  url: url(ROUTES.ats.path),
  description,
  dateModified: UPDATED.toISOString(),
  publisher: { "@id": ORG_ID },
  author: { "@id": ORG_ID },
});

/**
 * The ATS article page, with Article JSON-LD for search engines.
 * @param props - <PageProps> for /[locale]/ats, read for the locale
 */
const Ats = async ({ params }: PageProps<"/[locale]/ats">) => {
  const { locale } = await params;
  setRequestLocale(locale);
  const { description } = await routeText("ats", locale);
  const t = await getTranslations({ locale, namespace: "ats" });
  return (
    <>
      <JsonLd data={ld(description, t("title"))} />
      <ArticleTitle>{t("title")}</ArticleTitle>
      <p className="mt-g2 text-muted text-xs">
        {t.rich("updated", {
          date: UPDATED.toLocaleDateString(locale, { dateStyle: "long", timeZone: "UTC" }),
          time: (c) => <time dateTime={UPDATED.toISOString()}>{c}</time>,
        })}
      </p>

      <p className="mt-g4 leading-relaxed">{t("intro")}</p>

      <ArticleHeading>{t("rejectHeading")}</ArticleHeading>
      <p className="mt-g3 leading-relaxed">{t("reject")}</p>
      <p className="mt-g3 leading-relaxed">{t("filtersLead")}</p>
      <ul className="mt-g2 list-disc space-y-g1 pl-g4 leading-relaxed">
        {FILTERS.map((k) => (
          <li key={k}>{t.rich(`filters.${k}`, { b: (c) => <strong>{c}</strong> })}</li>
        ))}
      </ul>

      <ArticleHeading>{t("parsingHeading")}</ArticleHeading>
      <p className="mt-g3 leading-relaxed">{t("parsing")}</p>
      <ul className="mt-g2 list-disc space-y-g1 pl-g4 leading-relaxed">
        {FAILURES.map((k) => (
          <li key={k}>{t(`failures.${k}`)}</li>
        ))}
      </ul>
      <p className="mt-g3 leading-relaxed">
        {t.rich("panel", {
          link: (c) => (
            <Link href="/" className={A}>
              {c}
            </Link>
          ),
        })}
      </p>

      <ArticleHeading>{t("systemsHeading")}</ArticleHeading>
      <p className="mt-g3 leading-relaxed">{t("systems")}</p>
      <dl className="mt-g4 border-line border-t">
        {SYSTEMS.map((s) => (
          <div key={s.id} className="border-line border-b py-g3">
            <dt className="font-semibold">{s.name}</dt>
            <dd className="mt-g1 text-sm leading-relaxed">{t(`system.${s.id}.who`)}</dd>
            <dd className="mt-g1 text-muted text-sm leading-relaxed">
              {t("applying", { text: t(`system.${s.id}.apply`) })}
            </dd>
          </div>
        ))}
      </dl>

      <ArticleHeading>{t("snapshotHeading")}</ArticleHeading>
      <p className="mt-g3 leading-relaxed">
        {t("snapshot", { dated: SNAPSHOT ? "yes" : "no", date: SNAPSHOT ?? "" })}
      </p>
      <ul className="mt-g2 space-y-g1">
        {BOARDS.map(([board, companies]) => (
          <li key={board}>
            <span className="font-semibold capitalize">{board}</span>{" "}
            <span className="text-muted tabular-nums">{companies.size}</span>
            <span className="block text-muted text-sm">{[...companies].sort().join(", ")}</span>
          </li>
        ))}
      </ul>
      <p className="mt-g3 text-muted text-xs">{t("snapshotNote")}</p>

      <ArticleHeading>{t("doHeading")}</ArticleHeading>
      <ul className="mt-g2 list-disc space-y-g1 pl-g4 leading-relaxed">
        {TODO.map((k) => (
          <li key={k}>{t(`do.${k}`)}</li>
        ))}
      </ul>

      <ArticleHeading>{t("sourcesHeading")}</ArticleHeading>
      <ul className="mt-g2 list-disc space-y-g1 pl-g4 text-sm">
        {SOURCES.map((s) => (
          <li key={s.id}>
            <a className={A} href={s.href} target="_blank" rel="noreferrer">
              {t(`sources.${s.id}`)}
            </a>
          </li>
        ))}
      </ul>
    </>
  );
};

export default Ats;
