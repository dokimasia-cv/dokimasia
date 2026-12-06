/**
 * @file src/app/[locale]/(articles)/rules/page.tsx
 * @desc The /rules article: every grading rule with its score, points, regional scope and
 *       the studies behind it.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { setRequestLocale } from "next-intl/server";
import { GuideLinks } from "@/components/features/grade/guide-links";
import { GROUPS } from "@/components/features/grade/rules";
import { ArticleTitle } from "@/components/layout/article";
import { JsonLd } from "@/components/layout/json-ld";
import { LINK_QUIET } from "@/components/ui";
import { cite, studiesFor } from "@/data/studies";
import { Link } from "@/i18n/navigation";
import { RULES } from "@/lib/grade";
import { pointsByRule } from "@/lib/grade/points";
import { regionalRules } from "@/lib/grade/rules/regional";
import { lastModified } from "@/lib/seo/lastmod";
import { ORG_ID, pageMeta, ROUTES, url } from "@/lib/seo/meta";

export const metadata = pageMeta(ROUTES.rules);

const POINTS = pointsByRule();
const REGIONAL = new Set(regionalRules.map((r) => r.meta.id));
const UPDATED = lastModified(ROUTES.rules.source);
const SCORE = {
  ats: "ATS",
  professionalism: "professionalism",
  personality: "personality",
  hirability: "hirability",
  larp: "LARP",
  flag: "flag, never scored",
};
/**
 * Format a point value with an explicit sign, using a real minus sign for negatives.
 * @param n - point value
 * @returns text like "+5" or "−3"
 */
const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`.replace("-", "−"));

const LD = {
  "@type": "ItemList",
  name: "Dokimasia resume rules",
  url: url(ROUTES.rules.path),
  description: ROUTES.rules.description,
  dateModified: UPDATED.toISOString(),
  publisher: { "@id": ORG_ID },
  numberOfItems: RULES.length,
  itemListElement: RULES.map((r, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: r.meta.title,
    description: r.meta.why,
    url: url(`${ROUTES.rules.path}#${r.meta.id}`),
  })),
};

/**
 * The grading rules article page, with ItemList JSON-LD for search engines.
 * @param props - <PageProps> for /[locale]/rules, read for the locale
 */
const Rules = async ({ params }: PageProps<"/[locale]/rules">) => {
  setRequestLocale((await params).locale);
  return (
    <>
      <JsonLd data={LD} />
      <ArticleTitle>Resume rules</ArticleTitle>
      <p className="mt-g3 leading-relaxed">
        These are the {RULES.length} rules Dokimasia grades a resume with, read from the same code
        that does the grading. Each one says what it checks, why, which score it moves and by how
        many points. Where a study backs a rule, it links to the{" "}
        <Link href="/sources/" className={LINK_QUIET}>
          sources
        </Link>
        .
      </p>
      <p className="mt-g2 text-muted text-xs">
        Last updated{" "}
        <time dateTime={UPDATED.toISOString()}>
          {UPDATED.toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" })}
        </time>
      </p>
      <nav aria-label="Topics" className="mt-g5 flex flex-wrap gap-g2 text-xs">
        {GROUPS.map(([g, label]) => (
          <a key={g} href={`#${g}`} className="border border-line px-g2 py-g1 hover:text-fg">
            {label}{" "}
            <span className="text-muted tabular-nums">
              {RULES.filter((r) => r.meta.group === g).length}
            </span>
          </a>
        ))}
      </nav>
      {GROUPS.map(([g, label]) => {
        const rules = RULES.filter((r) => r.meta.group === g);
        if (!rules.length) return null;
        return (
          <section key={g} id={g} className="mt-g6 scroll-mt-g5">
            <h2 className="border-line border-t pt-g4 font-semibold text-base">{label}</h2>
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
                    <h3 className="font-medium leading-snug">{r.meta.title}</h3>
                    <p className="mt-g1 text-sm leading-relaxed">{r.meta.why}</p>
                    <p className="mt-g2 text-muted text-xs">
                      {SCORE[r.meta.score]}
                      {points.length > 0 && (
                        <> · {points.map((p) => `${p.key} ${signed(p.points)}`).join(", ")}</>
                      )}
                      {REGIONAL.has(r.meta.id) && " · depends on region"}
                      {r.meta.score === "personality" &&
                        points.length > 0 &&
                        " · raw points, scaled up in the grade so a flawless document reaches 100"}
                    </p>
                    {(studies.length > 0 || r.meta.source) && (
                      <p className="mt-g1 text-muted text-xs">
                        Source: {r.meta.source}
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
    </>
  );
};

export default Rules;
