/**
 * @file src/app/[locale]/(articles)/certs/page.tsx
 * @desc The /certs article: certifications with cost, renewal period and where job posts
 *       require them, sorted by how many snapshot listings name each one.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArticleTitle } from "@/components/layout/article";
import { JsonLd } from "@/components/layout/json-ld";
import { LINK_QUIET } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { CERTS, type Cert } from "@/lib/certs";
import { ORG_ID, ROUTES, routeMeta, routeText, url } from "@/lib/seo/meta";
import LISTINGS from "../../../../../public/data/listings.json";

export const generateMetadata = async ({ params }: PageProps<"/[locale]/certs">) =>
  routeMeta("certs", (await params).locale);

// Labels are under "fields" in certs.json.
const FIELDS = [
  "security",
  "cloud",
  "networking",
  "it-support",
  "it-service-management",
  "software",
  "data",
  "project-management",
  "finance",
  "healthcare",
  "trades",
  "hr",
] as const;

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

/**
 * ItemList JSON-LD for search engines.
 * @param description - the page description in its language
 * @param name - the list's name in the page's language
 * @returns the structured data
 */
const ld = (description: string, name: string) => ({
  "@type": "ItemList",
  name,
  url: url(ROUTES.certs.path),
  description,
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
});

/**
 * The certifications article page, with ItemList JSON-LD for search engines.
 * @param props - <PageProps> for /[locale]/certs, read for the locale
 */
const Certs = async ({ params }: PageProps<"/[locale]/certs">) => {
  const { locale } = await params;
  setRequestLocale(locale);
  const { description } = await routeText("certs", locale);
  const t = await getTranslations({ locale, namespace: "certs" });
  // Requirement text is keyed by cert id, which the message types cannot list.
  const req = t as unknown as ((key: string) => string) & { has: (key: string) => boolean };
  const usd = (n?: number) =>
    n === undefined
      ? t("costVaries")
      : new Intl.NumberFormat(locale, {
          style: "currency",
          currency: "USD",
          maximumFractionDigits: 0,
        }).format(n);
  return (
    <>
      <JsonLd data={ld(description, t("ldName"))} />
      <ArticleTitle>{t("title")}</ArticleTitle>
      <p className="mt-g3 leading-relaxed">{t("intro")}</p>
      <p className="mt-g2 leading-relaxed">
        {t.rich("uses", {
          link: (c) => (
            <Link href="/rules/#certs" className={LINK_QUIET}>
              {c}
            </Link>
          ),
        })}
      </p>
      <p className="mt-g2 text-muted text-xs">
        {t.rich("note", {
          n: CERTS.length,
          required: REQUIRED,
          date: new Date(OLDEST).toLocaleDateString(locale, { dateStyle: "long", timeZone: "UTC" }),
          time: (c) => <time dateTime={OLDEST}>{c}</time>,
        })}
        {named.size > 0 && t("listingsNote", { n: listings.length })}
      </p>
      <nav aria-label={t("fieldsLabel")} className="mt-g5 flex flex-wrap gap-g2 text-xs">
        {FIELDS.map((f) => (
          <a key={f} href={`#${f}`} className="border border-line px-g2 py-g1 hover:text-fg">
            {t(`fields.${f}`)}{" "}
            <span className="text-muted tabular-nums">
              {CERTS.filter((c) => c.field === f).length}
            </span>
          </a>
        ))}
      </nav>
      {FIELDS.map((f) => {
        const certs = sorted(CERTS.filter((c) => c.field === f));
        if (!certs.length) return null;
        return (
          <section key={f} id={f} className="mt-g6 scroll-mt-g5">
            <h2 className="border-line border-t pt-g4 font-semibold text-base">
              {t(`fields.${f}`)}
            </h2>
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
                        {t("requiredBadge")}
                      </span>
                    )}
                  </h3>
                  <p className="mt-g1 text-muted text-xs">
                    {c.issuer} · {t(`levels.${c.level}`)} · {usd(c.costUsd)} ·{" "}
                    {t("renew", { years: c.renewYears ?? 0 })}
                    {named.has(c.id) && t("share", { pct: Math.round(share(c.id) * 1000) / 10 })}
                    {!c.verified && t("unverified")}
                  </p>
                  {c.required && (
                    <p className="mt-g1 text-sm leading-relaxed">
                      {t("requiredBy", { by: req(`required.${c.id}.by`) })}
                      {req.has(`required.${c.id}.note`) && ` ${req(`required.${c.id}.note`)}`}{" "}
                      <a
                        href={c.required.source}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-muted text-xs underline underline-offset-2"
                      >
                        {t("source")}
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
