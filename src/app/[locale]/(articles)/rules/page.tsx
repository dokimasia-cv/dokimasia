/**
 * @file src/app/[locale]/(articles)/rules/page.tsx
 * @desc The /rules article: every grading rule with its score, points, regional scope and
 *       the studies behind it.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { getTranslations, setRequestLocale } from "next-intl/server";
import { GuideLinks } from "@/components/features/grade/guide-links";
import { ArticleTitle } from "@/components/layout/article";
import { JsonLd } from "@/components/layout/json-ld";
import { LINK_QUIET } from "@/components/ui";
import { GROUPS } from "@/const/rule-groups";
import { cite, studiesFor } from "@/data/studies";
import { Link } from "@/i18n/navigation";
import { Messages } from "@/i18n/provider";
import { RULES } from "@/lib/grade";
import { pointsByRule } from "@/lib/grade/points";
import { regionalRules } from "@/lib/grade/rules/regional";
import { lastModified } from "@/lib/seo/lastmod";
import { ORG_ID, ROUTES, routeMeta, routeText, url } from "@/lib/seo/meta";

export const generateMetadata = async ({ params }: PageProps<"/[locale]/rules">) =>
  routeMeta("rules", (await params).locale);

const POINTS = pointsByRule();
const REGIONAL = new Set(regionalRules.map((r) => r.meta.id));
const UPDATED = lastModified(ROUTES.rules.source);
/**
 * Format a point value with an explicit sign, using a real minus sign for negatives.
 * @param n - point value
 * @returns text like "+5" or "−3"
 */
const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`.replace("-", "−"));

/**
 * Structured data for the rule list.
 * @param description - the page description in its language
 * @param name - the list's name
 * @param tr - rule titles and reasons
 */
const ld = (description: string, name: string, tr: (key: string) => string) => ({
  "@type": "ItemList",
  name,
  url: url(ROUTES.rules.path),
  description,
  dateModified: UPDATED.toISOString(),
  publisher: { "@id": ORG_ID },
  numberOfItems: RULES.length,
  itemListElement: RULES.map((r, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: tr(`${r.meta.id}.title`),
    description: tr(`${r.meta.id}.why`),
    url: url(`${ROUTES.rules.path}#${r.meta.id}`),
  })),
});

/**
 * The grading rules article page, with ItemList JSON-LD for search engines.
 * @param props - <PageProps> for /[locale]/rules, read for the locale
 */
const Rules = async ({ params }: PageProps<"/[locale]/rules">) => {
  const { locale } = await params;
  setRequestLocale(locale);
  const { description } = await routeText("rules", locale);
  const [t, ta, tg, trRaw] = await Promise.all([
    getTranslations("articles.rules"),
    getTranslations("articles"),
    getTranslations("grade.how.groups"),
    getTranslations("rules"),
  ]);
  const tr = (key: string) => trRaw(key as never);
  return (
    <Messages ns={["grade"]}>
      <JsonLd data={ld(description, t("ldName"), tr)} />
      <ArticleTitle>{t("title")}</ArticleTitle>
      <p className="mt-g3 leading-relaxed">
        {t.rich("intro", {
          n: RULES.length,
          link: (chunks) => (
            <Link href="/sources/" className={LINK_QUIET}>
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
        {GROUPS.map((g) => (
          <a key={g} href={`#${g}`} className="border border-line px-g2 py-g1 hover:text-fg">
            {tg(g)}{" "}
            <span className="text-muted tabular-nums">
              {RULES.filter((r) => r.meta.group === g).length}
            </span>
          </a>
        ))}
      </nav>
      {GROUPS.map((g) => {
        const rules = RULES.filter((r) => r.meta.group === g);
        if (!rules.length) return null;
        return (
          <section key={g} id={g} className="mt-g6 scroll-mt-g5">
            <h2 className="border-line border-t pt-g4 font-semibold text-base">{tg(g)}</h2>
            <GuideLinks group={g} />
            <ol className="mt-g4 divide-y divide-line">
              {rules.map((r) => {
                const points = POINTS.get(r.meta.id) ?? [];
                const studies = studiesFor(r.meta.id);
                return (
                  <li
                    key={r.meta.id}
                    id={r.meta.id}
                    className="scroll-mt-g5 py-g4 first:pt-0 target:bg-surface"
                  >
                    <h3 className="font-medium leading-snug">{tr(`${r.meta.id}.title`)}</h3>
                    <p className="mt-g1 text-sm leading-relaxed">{tr(`${r.meta.id}.why`)}</p>
                    <p className="mt-g2 text-muted text-xs">
                      {t(`scores.${r.meta.score}`)}
                      {points.length > 0 && (
                        <> · {points.map((p) => `${p.key} ${signed(p.points)}`).join(", ")}</>
                      )}
                      {REGIONAL.has(r.meta.id) && t("regional")}
                      {r.meta.score === "personality" && points.length > 0 && t("scaled")}
                    </p>
                    {(studies.length > 0 || r.meta.source) && (
                      <p className="mt-g1 text-muted text-xs">
                        {r.meta.source && ta("source", { source: r.meta.source })}
                        {r.meta.source && studies.length > 0 && "; "}
                        {studies.map((s, i) => (
                          <span key={s.id}>
                            {i > 0 && ", "}
                            <Link href={`/sources/#${s.id}`} className={LINK_QUIET}>
                              {cite(s)}
                            </Link>
                          </span>
                        ))}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </Messages>
  );
};

export default Rules;
