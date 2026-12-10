/**
 * @file src/components/layout/footer.tsx
 * @desc Site footer: the wordmark with the privacy line, three link columns (tools, reference,
 *       project), then a bar with the licence, the author credit, GitHub and the language menu.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Thu Dec 10, 2026
 */
import { getTranslations } from "next-intl/server";
import { Icon } from "@/components/ui";
import { FOOTER_COLUMNS } from "@/const/nav";
import { AUTHOR, LICENSE_URL, REPO } from "@/const/site";
import { Link } from "@/i18n/navigation";
import { LanguageMenu } from "./language-menu";

/** Column link look; 40px tall on touch screens, compact on desktop. */
const LINK =
  "inline-flex min-h-10 items-center text-muted underline-offset-4 hover:text-fg hover:underline sm:min-h-7";

/** Inline link inside a sentence. */
const INLINE = "underline-offset-4 hover:text-fg hover:underline";

type Column = (typeof FOOTER_COLUMNS)[number];

/**
 * Order a column's links longest label first, so the column tapers. Tools keep the order of the
 * nav bar at the top of the page.
 * @param col - the column
 * @param label - the link's label in the page's language
 * @returns the links in display order
 */
const sorted = (col: Column, label: (key: string) => string) =>
  col.key === "tools"
    ? col.links
    : [...col.links].sort((a, b) => label(b.key).length - label(a.key).length);

/**
 * Bottom of every page.
 * @param props.locale - the page's locale
 */
export const Footer = async ({ locale }: { locale: string }) => {
  const t = await getTranslations({ locale, namespace: "common" });
  return (
    <footer className="mt-g8 border-line border-t text-sm">
      <div className="mx-auto grid max-w-6xl grid-cols-3 gap-x-g4 gap-y-g6 px-g4 py-g6 lg:grid-cols-[2fr_1fr_1fr_1fr] lg:gap-x-g6">
        <div className="col-span-3 max-w-[36ch] lg:col-span-1">
          <Link href="/" className="inline-flex items-center font-semibold tracking-tight">
            <span aria-hidden="true" className="mr-[1ch] font-normal text-muted">
              ┌
            </span>
            {/* i18n-ignore: the product name */}
            dokimasia
          </Link>
          <p className="mt-g3 text-muted leading-relaxed">{t("layout.privacyLine")}</p>
        </div>
        {FOOTER_COLUMNS.map((col) => (
          <nav key={col.key} aria-label={t(`layout.columns.${col.key}`)}>
            <h2 className="font-medium text-xs">
              <span aria-hidden="true" className="mr-[1ch] text-muted">
                ┌
              </span>
              {t(`layout.columns.${col.key}`)}
            </h2>
            <ul className="mt-g3 flex flex-col">
              {sorted(col, (k) => t(`nav.${k}` as never)).map((n) => (
                <li key={n.href}>
                  <Link className={LINK} href={n.href}>
                    {t(`nav.${n.key}` as never)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-line border-t">
        <div className="mx-auto flex max-w-6xl flex-col gap-g3 px-g4 py-g4 text-muted text-xs sm:flex-row sm:items-center sm:justify-between">
          <p className="leading-relaxed">
            {t.rich("layout.openSource", {
              link: (chunks) => (
                <a className={INLINE} href={LICENSE_URL} target="_blank" rel="noreferrer">
                  {chunks}
                </a>
              ),
            })}{" "}
            {t("layout.builtBy")}{" "}
            <a className={INLINE} href={AUTHOR.url} target="_blank" rel="author noreferrer">
              {/* i18n-ignore: a person's name */}
              {AUTHOR.name}
            </a>
            .
          </p>
          <div className="-mx-g2 flex items-center">
            <a
              className="inline-flex min-h-10 min-w-10 items-center justify-center px-g2 hover:text-fg sm:min-h-8"
              href={REPO}
              target="_blank"
              rel="noreferrer"
              aria-label={t("layout.githubNewTab")}
              title={t("layout.github")}
            >
              <Icon name="github" />
            </a>
            <LanguageMenu label={t("layout.language")} />
          </div>
        </div>
      </div>
    </footer>
  );
};
