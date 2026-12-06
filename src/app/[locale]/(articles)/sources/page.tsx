/**
 * @file src/app/[locale]/(articles)/sources/page.tsx
 * @desc The /sources article: the peer-reviewed hiring studies behind the grader's weights,
 *       grouped by the topic of the first rule each one backs.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { setRequestLocale } from "next-intl/server";
import { GROUPS } from "@/components/features/grade/rules";
import { ArticleTitle } from "@/components/layout/article";
import { JsonLd } from "@/components/layout/json-ld";
import { LINK_QUIET } from "@/components/ui";
import { cite, STUDIES, type Study } from "@/data/studies";
import { Link } from "@/i18n/navigation";
import { RULES } from "@/lib/grade";
import type { RuleGroup } from "@/lib/grade/rules";
import { lastModified } from "@/lib/seo/lastmod";
import { ORG_ID, pageMeta, ROUTES, url } from "@/lib/seo/meta";

export const metadata = pageMeta(ROUTES.sources);

const groupOf = new Map(RULES.map((r) => [r.meta.id, r.meta.group]));
const titleOf = new Map(RULES.map((r) => [r.meta.id, r.meta.title]));

/**
 * Group the studies under the topic of the first rule each one backs, newest first, leaving out topics with no studies.
 * @returns tuples of group id, label and its studies
 */
const byGroup = (): [RuleGroup, string, Study[]][] => {
  return GROUPS.map(
    ([g, label]) =>
      [
        g,
        label,
        STUDIES.filter((s) => groupOf.get(s.rules[0]) === g).sort((a, b) => b.year - a.year),
      ] as [RuleGroup, string, Study[]],
  ).filter(([, , list]) => list.length);
};

const UPDATED = lastModified(ROUTES.sources.source);

const LD = {
  "@type": "CollectionPage",
  name: "Research behind the resume rules",
  url: url(ROUTES.sources.path),
  description: ROUTES.sources.description,
  dateModified: UPDATED.toISOString(),
  publisher: { "@id": ORG_ID },
  hasPart: STUDIES.map((s) => ({
    "@type": "ScholarlyArticle",
    name: s.title,
    author: s.authors.map((a) => ({ "@type": "Person", name: a })),
    datePublished: String(s.year),
    identifier: `doi:${s.doi}`,
    sameAs: `https://doi.org/${s.doi}`,
    isPartOf: { "@type": "Periodical", name: s.venue },
  })),
};

/**
 * The research sources article page, with CollectionPage JSON-LD for search engines.
 * @param props - <PageProps> for /[locale]/sources, read for the locale
 */
const Sources = async ({ params }: PageProps<"/[locale]/sources">) => {
  setRequestLocale((await params).locale);
  const groups = byGroup();
  return (
    <>
      <JsonLd data={LD} />
      <ArticleTitle>Sources</ArticleTitle>
      <p className="mt-g3 leading-relaxed">
        {STUDIES.length} peer-reviewed studies set the weights of the grading rules. Each DOI was
        checked. Most studies looked at entry-level clerical, sales or graduate jobs, not software
        roles, so every entry says who was studied. Each study lists the{" "}
        <Link href="/rules/" className={LINK_QUIET}>
          rules
        </Link>{" "}
        it backs.
      </p>
      <p className="mt-g2 text-muted text-xs">
        Last updated{" "}
        <time dateTime={UPDATED.toISOString()}>
          {UPDATED.toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" })}
        </time>
      </p>
      <nav aria-label="Topics" className="mt-g5 flex flex-wrap gap-g2 text-xs">
        {groups.map(([g, label, list]) => (
          <a key={g} href={`#${g}`} className="border border-line px-g2 py-g1 hover:text-fg">
            {label} <span className="text-muted tabular-nums">{list.length}</span>
          </a>
        ))}
      </nav>
      {groups.map(([g, label, list]) => (
        <section key={g} id={g} className="mt-g6 scroll-mt-g5">
          <h2 className="border-line border-t pt-g4 font-semibold text-base">{label}</h2>
          <ol className="mt-g4 divide-y divide-line">
            {list.map((s) => (
              <li key={s.id} id={s.id} className="scroll-mt-g5 py-g4 first:pt-0 target:bg-surface">
                <a
                  href={`https://doi.org/${s.doi}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium leading-snug underline-offset-2 hover:underline"
                >
                  {s.title}
                </a>
                <p className="mt-g1 text-muted text-xs">
                  {cite(s)} · <i>{s.venue}</i>
                </p>
                <p className="mt-g2 text-sm leading-relaxed">{s.finding}</p>
                <p className="mt-g2 text-muted text-xs">Studied: {s.population}</p>
                <ul className="mt-g2 flex flex-wrap gap-g2 text-xs" aria-label="Rules it backs">
                  {s.rules.map((r) => (
                    <li key={r}>
                      <Link
                        href={`/rules/#${r}`}
                        className="block border border-line px-g2 py-0.5 hover:text-fg"
                      >
                        {titleOf.get(r) ?? r}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>
      ))}
      <p className="mt-g6 text-muted text-xs">
        Rules with no study here rest on practitioner guides or parser behaviour; the{" "}
        <Link href="/rules/" className="underline">
          rule list
        </Link>{" "}
        names their source.
      </p>
    </>
  );
};

export default Sources;
