/**
 * @file src/app/[locale]/(articles)/certs/page.tsx
 * @desc The /certs article: certifications with cost, renewal period and where job posts
 *       require them, sorted by how many snapshot listings name each one.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { setRequestLocale } from "next-intl/server";
import { ArticleTitle } from "@/components/layout/article";
import { JsonLd } from "@/components/layout/json-ld";
import { LINK_QUIET } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { CERTS, type Cert } from "@/lib/certs";
import { ORG_ID, pageMeta, ROUTES, url } from "@/lib/seo/meta";
import LISTINGS from "../../../../../public/data/listings.json";

export const metadata = pageMeta(ROUTES.certs);

const FIELDS: [string, string][] = [
  ["security", "security"],
  ["cloud", "cloud"],
  ["networking", "networking"],
  ["it-support", "IT support"],
  ["it-service-management", "IT service management"],
  ["software", "software"],
  ["data", "data"],
  ["project-management", "project management"],
  ["finance", "finance"],
  ["healthcare", "healthcare"],
  ["trades", "trades and transport"],
  ["hr", "HR"],
];

// How many snapshot listings name each cert. The snapshot is tech companies only.
const listings = LISTINGS as { req?: { certs?: { required: string[]; preferred: string[] } } }[];
const named = new Map<string, number>();
for (const l of listings)
  for (const id of new Set([...(l.req?.certs?.required ?? []), ...(l.req?.certs?.preferred ?? [])]))
    named.set(id, (named.get(id) ?? 0) + 1);
/**
 * Fraction of snapshot listings that name a certification as required or preferred.
 * @param id - certification id
 * @returns a number from 0 to 1
 */
const share = (id: string) => (named.get(id) ?? 0) / Math.max(1, listings.length);

/**
 * Format an exam cost for display.
 * @param n - cost in US dollars, if known
 * @returns the cost as dollars with a thousands separator, or "cost varies"
 */
const usd = (n?: number) => (n === undefined ? "cost varies" : `$${n.toLocaleString("en-US")}`);
/**
 * Describe how often a certification has to be renewed.
 * @param c - the certification
 * @returns "never expires", "renew yearly" or "renew every N years"
 */
const renew = (c: Cert) =>
  c.renewYears === undefined
    ? "never expires"
    : c.renewYears === 1
      ? "renew yearly"
      : `renew every ${c.renewYears} years`;
/**
 * Order certifications by how often listings name them, then required before optional, then by name.
 * @param cs - certifications to order
 * @returns a sorted copy
 */
const sorted = (cs: Cert[]) =>
  [...cs].sort(
    (a, b) =>
      share(b.id) - share(a.id) ||
      Number(b.signal === "required") - Number(a.signal === "required") ||
      a.name.localeCompare(b.name),
  );
const OLDEST = CERTS.map((c) => c.checked).sort()[0];
const REQUIRED = CERTS.filter((c) => c.signal === "required").length;

const LD = {
  "@type": "ItemList",
  name: "Certifications: cost, renewal and where they are required",
  url: url(ROUTES.certs.path),
  description: ROUTES.certs.description,
  dateModified: OLDEST,
  publisher: { "@id": ORG_ID },
  numberOfItems: CERTS.length,
  itemListElement: CERTS.map((c, i) => ({
    "@type": "ListItem",
    position: i + 1,
    item: {
      "@type": "EducationalOccupationalCredential",
      name: c.name,
      url: c.url,
      credentialCategory: "certification",
      recognizedBy: { "@type": "Organization", name: c.issuer },
    },
  })),
};

/**
 * The certifications article page, with ItemList JSON-LD for search engines.
 * @param props - <PageProps> for /[locale]/certs, read for the locale
 */
const Certs = async ({ params }: PageProps<"/[locale]/certs">) => {
  setRequestLocale((await params).locale);
  return (
    <>
      <JsonLd data={LD} />
      <ArticleTitle>Certifications</ArticleTitle>
      <p className="mt-g3 leading-relaxed">
        Most certs barely move hiring. They matter in three cases: a law or contract requires one,
        the posting names one, or you are early in your career with little else to show. In a trial
        with 6,891 job seekers, certificates employers could check raised employment from 31% to
        36%. The average IT cert pay premium fell to 6.8% of base in 2025, its lowest in seven
        years.
      </p>
      <p className="mt-g2 leading-relaxed">
        Dokimasia uses this list two ways. In job match, a cert the listing requires and your resume
        lacks is flagged first, and a cert the listing doesn&apos;t name adds nothing. In grading, a
        cert never earns points: the{" "}
        <Link href="/rules/#certs" className={LINK_QUIET}>
          cert rules
        </Link>{" "}
        only check that each one is current, dated and easy to find.
      </p>
      <p className="mt-g2 text-muted text-xs">
        {CERTS.length} certs, {REQUIRED} of them required by a law or contract for some jobs. Cost
        is the exam fee in US dollars from the issuer&apos;s page, checked{" "}
        <time dateTime={OLDEST}>
          {new Date(OLDEST).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" })}
        </time>
        . Prices change often; follow the link before you pay.
        {named.size > 0 &&
          ` "Listings" is the share of the ${listings.length} tech job listings in our snapshot that name the cert, not a market figure.`}
      </p>
      <nav aria-label="Fields" className="mt-g5 flex flex-wrap gap-g2 text-xs">
        {FIELDS.map(([f, label]) => (
          <a key={f} href={`#${f}`} className="border border-line px-g2 py-g1 hover:text-fg">
            {label}{" "}
            <span className="text-muted tabular-nums">
              {CERTS.filter((c) => c.field === f).length}
            </span>
          </a>
        ))}
      </nav>
      {FIELDS.map(([f, label]) => {
        const certs = sorted(CERTS.filter((c) => c.field === f));
        if (!certs.length) return null;
        return (
          <section key={f} id={f} className="mt-g6 scroll-mt-g5">
            <h2 className="border-line border-t pt-g4 font-semibold text-base">{label}</h2>
            <ol className="mt-g4 divide-y divide-line">
              {certs.map((c) => (
                <li
                  key={c.id}
                  id={c.id}
                  className="scroll-mt-g5 py-g3 first:pt-0 target:bg-surface"
                >
                  <h3 className="font-medium leading-snug">
                    <a
                      href={c.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline-offset-2 hover:underline"
                    >
                      {c.name}
                    </a>
                    {c.signal === "required" && (
                      <span className="ml-g2 border border-line px-g2 py-0.5 font-normal text-xs">
                        required for some jobs
                      </span>
                    )}
                  </h3>
                  <p className="mt-g1 text-muted text-xs">
                    {c.issuer} · {c.level} · {usd(c.costUsd)} · {renew(c)}
                    {named.has(c.id) && ` · in ${Math.round(share(c.id) * 1000) / 10}% of listings`}
                    {!c.verified && " · price not confirmed on the issuer's page"}
                  </p>
                  {c.required && (
                    <p className="mt-g1 text-sm leading-relaxed">
                      Required by {c.required.by}.{c.required.note && ` ${c.required.note}`}{" "}
                      <a
                        href={c.required.source}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-muted text-xs underline underline-offset-2"
                      >
                        source
                      </a>
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </section>
        );
      })}
    </>
  );
};

export default Certs;
