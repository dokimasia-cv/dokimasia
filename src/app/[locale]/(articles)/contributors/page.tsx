/**
 * @file src/app/[locale]/(articles)/contributors/page.tsx
 * @desc The /contributors page: the lead developer, translators per language and everyone else
 *       with a commit, read from GitHub when the site is built. Bots are left out.
 * @author David @dvhsh (https://dvh.sh)
 * @created Mon Dec 7, 2026
 * @modified Mon Dec 7, 2026
 */
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArticleTitle } from "@/components/layout/article";
import { JsonLd } from "@/components/layout/json-ld";
import { LINK_QUIET } from "@/components/ui";
import { AUTHOR, REPO } from "@/const/site";
import { type Credits, loadCredits, type Person } from "@/lib/contributors";
import { ORG_ID, ROUTES, routeMeta, routeText, url } from "@/lib/seo/meta";

export const generateMetadata = async ({ params }: PageProps<"/[locale]/contributors">) =>
  routeMeta("contributors", (await params).locale);

/**
 * Structured data: the lead as author, everyone else as contributors.
 * @param description - the page description in its language
 * @param name - the page's name
 * @param credits - who to list
 */
const ld = (description: string, name: string, credits: Credits) => ({
  "@type": "AboutPage",
  name,
  url: url(ROUTES.contributors.path),
  description,
  publisher: { "@id": ORG_ID },
  about: {
    "@type": "WebApplication",
    name: "Dokimasia",
    url: url(ROUTES.home.path),
    author: { "@id": AUTHOR.id },
    contributor: [...credits.translations.flatMap((t) => t.people), ...credits.code].map((p) => ({
      "@type": "Person",
      name: p.login,
      url: p.url,
    })),
  },
});

/** A person as a link to their GitHub profile. */
const Card = ({ person, note }: { person: Person; note: string }) => (
  <li className="border border-line px-g3 py-g2">
    <a href={person.url} target="_blank" rel="noreferrer" className={`font-medium ${LINK_QUIET}`}>
      {person.login}
    </a>
    <p className="mt-g1 text-muted text-xs">{note}</p>
  </li>
);

/** Display name of a language code in the page's language, e.g. "lt" in English is "Lithuanian". */
const languageName = (code: string, locale: string): string => {
  try {
    return new Intl.DisplayNames([locale], { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
};

/**
 * The contributors page.
 * @param props - <PageProps> for /[locale]/contributors, read for the locale
 */
const Contributors = async ({ params }: PageProps<"/[locale]/contributors">) => {
  const { locale } = await params;
  setRequestLocale(locale);
  const { description } = await routeText("contributors", locale);
  const t = await getTranslations("contributors");
  const credits = await loadCredits();
  const commits = (n: number) => t("commits", { n });
  return (
    <>
      <JsonLd data={ld(description, t("title"), credits)} />
      <ArticleTitle>{t("title")}</ArticleTitle>
      <p className="mt-g3 leading-relaxed">{t("intro")}</p>

      <section className="mt-g6">
        <h2 className="border-line border-t pt-g4 font-semibold text-base">{t("lead")}</h2>
        <div className="mt-g4 border border-line px-g4 py-g3">
          <a
            href={AUTHOR.url}
            target="_blank"
            rel="author noreferrer"
            className={`font-semibold ${LINK_QUIET}`}
          >
            {AUTHOR.name}
          </a>
          <p className="mt-g1 text-muted text-sm">{t("leadRole")}</p>
        </div>
      </section>

      <section className="mt-g6">
        <h2 className="border-line border-t pt-g4 font-semibold text-base">{t("translators")}</h2>
        {credits.translations.length ? (
          credits.translations.map((tr) => (
            <div key={tr.code} className="mt-g4">
              <h3 className="font-medium text-sm">{languageName(tr.code, locale)}</h3>
              <ul className="mt-g2 grid gap-g2 sm:grid-cols-2">
                {tr.people.map((p) => (
                  <Card key={p.login} person={p} note={commits(p.commits)} />
                ))}
              </ul>
            </div>
          ))
        ) : (
          <p className="mt-g4 text-muted text-sm">{t("noTranslators")}</p>
        )}
      </section>

      {credits.code.length > 0 && (
        <section className="mt-g6">
          <h2 className="border-line border-t pt-g4 font-semibold text-base">{t("code")}</h2>
          <ul className="mt-g4 grid gap-g2 sm:grid-cols-2">
            {credits.code.map((p) => (
              <Card key={p.login} person={p} note={commits(p.commits)} />
            ))}
          </ul>
        </section>
      )}

      <p className="mt-g6 text-muted text-xs">
        {t.rich("footer", {
          link: (chunks) => (
            <a href={REPO} target="_blank" rel="noreferrer" className="underline">
              {chunks}
            </a>
          ),
        })}
      </p>
    </>
  );
};

export default Contributors;
