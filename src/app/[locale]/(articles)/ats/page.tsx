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
import { setRequestLocale } from "next-intl/server";
import { ArticleHeading, ArticleTitle } from "@/components/layout/article";
import { JsonLd } from "@/components/layout/json-ld";
import { Link } from "@/i18n/navigation";
import type { JobListing } from "@/lib/jobs/types";
import { lastModified } from "@/lib/seo/lastmod";
import { ORG_ID, pageMeta, ROUTES, url } from "@/lib/seo/meta";

export const metadata = pageMeta(ROUTES.ats);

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

const SYSTEMS: { name: string; who: string; apply: string }[] = [
  {
    name: "Workday Recruiting",
    who: "Part of Workday's HR suite. The most common system at Fortune 500 companies.",
    apply:
      'An account per employer, then a multi-page form. "Autofill with resume" fills the form from your file, and you fix what it got wrong.',
  },
  {
    name: "SAP SuccessFactors",
    who: "SAP's HR suite. Second at Fortune 500 companies, common in Europe and manufacturing.",
    apply: "An account, then a form that can be filled from your resume.",
  },
  {
    name: "Oracle Taleo / Oracle Recruiting",
    who: "Oracle's systems. Taleo is older and its share is falling.",
    apply: "Long forms, often filled by hand. Expect to retype your work history.",
  },
  {
    name: "iCIMS",
    who: "Large and mid-size employers, retail, healthcare.",
    apply: "Upload a resume, which fills a profile form you check.",
  },
  {
    name: "Greenhouse",
    who: "Tech companies, from startups to Airbnb and Stripe. The most common system across all companies in Jobscan's sample.",
    apply: "One page: name, email, resume upload, a few questions. No account.",
  },
  {
    name: "Lever",
    who: "Tech and mid-size companies. Owned by Employ, with Jobvite and JazzHR.",
    apply: "One page with a resume upload that fills name, email and links.",
  },
  {
    name: "Ashby",
    who: "Newer, popular with startups and AI companies.",
    apply: "One page with a resume upload, often with autofill.",
  },
];

const LD = {
  "@type": "Article",
  headline: "What an applicant tracking system does with your resume",
  url: url(ROUTES.ats.path),
  description: ROUTES.ats.description,
  dateModified: UPDATED.toISOString(),
  publisher: { "@id": ORG_ID },
  author: { "@id": ORG_ID },
};

/**
 * The ATS article page, with Article JSON-LD for search engines.
 * @param props - <PageProps> for /[locale]/ats, read for the locale
 */
const Ats = async ({ params }: PageProps<"/[locale]/ats">) => {
  setRequestLocale((await params).locale);
  return (
    <>
      <JsonLd data={LD} />
      <ArticleTitle>What an applicant tracking system does with your resume</ArticleTitle>
      <p className="mt-g2 text-muted text-xs">
        Last updated{" "}
        <time dateTime={UPDATED.toISOString()}>
          {UPDATED.toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" })}
        </time>
      </p>

      <p className="mt-g4 leading-relaxed">
        An applicant tracking system (ATS) is the database a company keeps applications in. It reads
        your file into fields (name, email, each job&apos;s title, company and dates), stores the
        text so recruiters can search it, and moves you through stages. A person decides who gets a
        call.
      </p>

      <ArticleHeading>Does an ATS reject resumes on its own?</ArticleHeading>
      <p className="mt-g3 leading-relaxed">
        Mostly no. The &quot;75% of resumes are rejected by ATS&quot; figure traces back to an
        unsourced 2012 sales pitch. In a 2025 interview study of 25 US recruiters, 23 said their
        system never rejects a resume by itself; two used strict match thresholds. The study was run
        by a resume-builder company and is small, so read it as a sign, not a census.
      </p>
      <p className="mt-g3 leading-relaxed">What does filter people out automatically:</p>
      <ul className="mt-g2 list-disc space-y-g1 pl-g4 leading-relaxed">
        <li>
          <strong>Knockout questions.</strong> &quot;Are you authorized to work in the US?&quot;,
          &quot;Do you have a bachelor&apos;s degree?&quot; A wrong answer can end the application.
        </li>
        <li>
          <strong>Volume.</strong> An entry-level posting can get hundreds of applications in days.
          Recruiters read the first ones and the ones a search turns up. Applying early matters.
        </li>
        <li>
          <strong>Search.</strong> Recruiters search the stored text for skills and titles. A skill
          spelled differently, or text the parser dropped, never matches.
        </li>
      </ul>

      <ArticleHeading>Where parsing goes wrong</ArticleHeading>
      <p className="mt-g3 leading-relaxed">
        Most systems hand your file to a parser, often a licensed one such as Textkernel (which
        bought Sovren), Daxtra, RChilli or HireAbility. Which employer uses which parser is rarely
        public. The failures are the same everywhere:
      </p>
      <ul className="mt-g2 list-disc space-y-g1 pl-g4 leading-relaxed">
        <li>Two columns read straight across, so lines from each side mix.</li>
        <li>Contact details in a header, footer or text box get skipped.</li>
        <li>Text inside images, icons for email and phone, and skill bars carry no words.</li>
        <li>
          Unusual section names (&quot;Where I&apos;ve been&quot;) are not recognized as Experience.
        </li>
        <li>Dates in odd formats leave job dates blank.</li>
      </ul>
      <p className="mt-g3 leading-relaxed">
        The{" "}
        <Link href="/" className={A}>
          grader
        </Link>
        &apos;s &quot;what an ats sees&quot; panel shows the form filled from your file and, for a
        PDF, the text in the order it is read, with dropped lines struck through.
      </p>

      <ArticleHeading>The systems you will meet</ArticleHeading>
      <p className="mt-g3 leading-relaxed">
        Jobscan checked Fortune 500 career pages in 2025: about 98% use an ATS, Workday at roughly
        39% and SuccessFactors at 13%. Across 13,000 companies of all sizes, Greenhouse led at 19%,
        then Workday 17.5%, Lever 15.6% and iCIMS 14.4%.
      </p>
      <dl className="mt-g4 border-line border-t">
        {SYSTEMS.map((s) => (
          <div key={s.name} className="border-line border-b py-g3">
            <dt className="font-semibold">{s.name}</dt>
            <dd className="mt-g1 text-sm leading-relaxed">{s.who}</dd>
            <dd className="mt-g1 text-muted text-sm leading-relaxed">Applying: {s.apply}</dd>
          </div>
        ))}
      </dl>

      <ArticleHeading>In Dokimasia&apos;s job snapshot</ArticleHeading>
      <p className="mt-g3 leading-relaxed">
        The listings on the job tab come from public job-board APIs
        {SNAPSHOT ? `, fetched ${SNAPSHOT}` : ""}. These tech companies post through:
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
      <p className="mt-g3 text-muted text-xs">
        A small, hand-picked list of tech employers, so it says nothing about market share.
      </p>

      <ArticleHeading>What to do</ArticleHeading>
      <ul className="mt-g2 list-disc space-y-g1 pl-g4 leading-relaxed">
        <li>One column, real text, standard section names, contact details in the body.</li>
        <li>Use the job&apos;s own words for skills you have, spelled the way it spells them.</li>
        <li>After uploading to a Workday-style form, read every field it filled.</li>
        <li>Answer knockout questions truthfully; they are the filter that is automatic.</li>
        <li>Apply in the first few days a posting is up.</li>
      </ul>

      <ArticleHeading>Sources</ArticleHeading>
      <ul className="mt-g2 list-disc space-y-g1 pl-g4 text-sm">
        <li>
          <a
            className={A}
            href="https://www.jobscan.co/blog/fortune-500-use-applicant-tracking-systems/"
            target="_blank"
            rel="noreferrer"
          >
            Jobscan, Fortune 500 ATS usage report
          </a>
        </li>
        <li>
          <a
            className={A}
            href="https://enhancv.com/blog/does-ats-reject-resumes/"
            target="_blank"
            rel="noreferrer"
          >
            Enhancv, interviews with 25 US recruiters on ATS rejection
          </a>
        </li>
        <li>
          <a className={A} href="https://textkernel.com/sovren" target="_blank" rel="noreferrer">
            Textkernel on Sovren
          </a>
        </li>
        <li>
          <a
            className={A}
            href="https://en.wikipedia.org/wiki/R%C3%A9sum%C3%A9_parsing"
            target="_blank"
            rel="noreferrer"
          >
            Wikipedia, résumé parsing
          </a>
        </li>
      </ul>
    </>
  );
};

export default Ats;
