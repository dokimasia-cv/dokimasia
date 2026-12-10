/**
 * @file src/app/[locale]/(articles)/sources/page.tsx
 * @desc The /sources article: the peer-reviewed hiring studies behind the grader's weights,
 *       grouped by the topic of the first rule each one backs.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArticleTitle } from "@/components/layout/article";
import { JsonLd } from "@/components/layout/json-ld";
import { LINK_QUIET } from "@/components/ui";
import { GROUPS } from "@/const/rule-groups";
import { cite, STUDIES, type Study } from "@/data/studies";
import { Link } from "@/i18n/navigation";
import { RULES } from "@/lib/grade";
import type { RuleGroup } from "@/lib/grade/rules";
import { lastModified } from "@/lib/seo/lastmod";
import { ORG_ID, ROUTES, routeMeta, routeText, url } from "@/lib/seo/meta";

export const generateMetadata = async ({ params }: PageProps<"/[locale]/sources">) =>
  routeMeta("sources", (await params).locale);

const groupOf = new Map(RULES.map((r) => [r.meta.id, r.meta.group]));

/**
 * Group the studies under the topic of the first rule each one backs, newest first, leaving out topics with no studies.
 * @returns tuples of group id and its studies
 */
const byGroup = (): [RuleGroup, Study[]][] => {
  return GROUPS.map(
    (g) =>
      [g, STUDIES.filter((s) => groupOf.get(s.rules[0]) === g).sort((a, b) => b.year - a.year)] as [
        RuleGroup,
        Study[],
      ],
  ).filter(([, list]) => list.length);
};

const UPDATED = lastModified(ROUTES.sources.source);

/**
 * Structured data for the page.
 * @param description - the page description in its language
 * @param name - the page's name
 */
const ld = (description: string, name: string) => ({
  "@type": "CollectionPage",
  name,
  url: url(ROUTES.sources.path),
  description,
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
});

/**
 * The research sources article page, with CollectionPage JSON-LD for search engines.
 * @param props - <PageProps> for /[locale]/sources, read for the locale
 */
const Sources = async ({ params }: PageProps<"/[locale]/sources">) => {
  const { locale } = await params;
  setRequestLocale(locale);
  const { description } = await routeText("sources", locale);
  const [t, ta, tg, trRaw] = await Promise.all([
    getTranslations("sources"),
    getTranslations("articles"),
    getTranslations("grade.how.groups"),
    getTranslations("rules"),
  ]);
  const tr = (key: string) => trRaw(key as never);
  const st = (key: string) => t(key as never);
  const groups = byGroup();
  return (
    <>
      <JsonLd data={ld(description, t("ldName"))} />
      <ArticleTitle>{t("title")}</ArticleTitle>
      <p className="mt-g3 leading-relaxed">
        {t.rich("intro", {
          n: STUDIES.length,
          link: (chunks) => (
            <Link href="/rules/" className={LINK_QUIET}>
              {chunks}
            </Link>
          ),
        })}
      </p>
      <p className="mt-g2 text-muted text-xs">
        {ta.rich("updated", {
          date: UPDATED.toLocaleDateString(locale, { dateStyle: "long", timeZone: "UTC" }),
          time: (chunks) => <time dateTime={UPDATED.toISOString()}>{chunks}</time>,
        })}
      </p>
      <nav aria-label={ta("topics")} className="mt-g5 flex flex-wrap gap-g2 text-xs">
        {groups.map(([g, list]) => (
          <a key={g} href={`#${g}`} className="border border-line px-g2 py-g1 hover:text-fg">
            {tg(g)} <span className="text-muted tabular-nums">{list.length}</span>
          </a>
        ))}
      </nav>
      {groups.map(([g, list]) => (
        <section key={g} id={g} className="mt-g6 scroll-mt-g5">
          <h2 className="border-line border-t pt-g4 font-semibold text-base">{tg(g)}</h2>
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
                <p className="mt-g2 text-sm leading-relaxed">{st(`studies.${s.id}.finding`)}</p>
                <p className="mt-g2 text-muted text-xs">
                  {t("studied", { population: st(`studies.${s.id}.population`) })}
                </p>
                <ul className="mt-g2 flex flex-wrap gap-g2 text-xs" aria-label={t("backs")}>
                  {s.rules.map((r) => (
                    <li key={r}>
                      <Link
                        href={`/rules/#${r}`}
                        className="block border border-line px-g2 py-0.5 hover:text-fg"
                      >
                        {tr(`${r}.title`)}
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
        {t.rich("footer", {
          link: (chunks) => (
            <Link href="/rules/" className="underline">
              {chunks}
            </Link>
          ),
        })}
      </p>
      <p className="mt-g2 text-muted text-xs">
        {t.rich("data", {
          link: (chunks) => (
            <a
              href="https://www.kaggle.com/datasets/snehaanbhawal/resume-dataset"
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              {chunks}
            </a>
          ),
        })}
      </p>
    </>
  );
};

export default Sources;
