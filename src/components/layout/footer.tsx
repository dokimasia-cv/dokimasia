/**
 * @file src/components/layout/footer.tsx
 * @desc Site footer: privacy line, licence, author credit, reference pages, the GitHub link and the language
 *       menu.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { getTranslations } from "next-intl/server";
import { Icon } from "@/components/ui";
import { FOOTER_NAV } from "@/const/nav";
import { AUTHOR, LICENSE_URL, REPO } from "@/const/site";
import { Link } from "@/i18n/navigation";
import { LanguageMenu } from "./language-menu";

/** Footer link look; 40px tall on touch screens. */
const LINK =
  "inline-flex min-h-10 items-center px-g1 underline-offset-4 hover:text-fg hover:underline sm:min-h-8 sm:px-g2";

/**
 * Bottom of every page.
 * @param props.locale - the page's locale
 */
export const Footer = async ({ locale }: { locale: string }) => {
  const t = await getTranslations({ locale, namespace: "common" });
  return (
    <footer className="mt-g7 border-line border-t text-muted text-xs">
      <div className="mx-auto flex max-w-6xl flex-col gap-g1 px-g4 py-g4 sm:flex-row sm:items-center sm:justify-between">
        <p>
          {t("layout.privacyLine")}{" "}
          <a
            className="underline-offset-4 hover:underline"
            href={LICENSE_URL}
            target="_blank"
            rel="noreferrer"
          >
            {/* i18n-ignore: the licence name */}
            MIT
          </a>
          . {t("layout.builtBy")}{" "}
          <a
            className="underline-offset-4 hover:underline"
            href={AUTHOR.url}
            target="_blank"
            rel="author noreferrer"
          >
            {/* i18n-ignore: a person's name */}
            {AUTHOR.name}
          </a>
          .
        </p>
        <nav
          aria-label={t("layout.footerLabel")}
          className="-mx-g2 flex flex-wrap items-center sm:justify-end"
        >
          {FOOTER_NAV.map((n) => (
            <Link key={n.href} className={LINK} href={n.href}>
              {t(`nav.${n.key}`)}
            </Link>
          ))}
          <a
            className="inline-flex min-h-10 min-w-10 items-center justify-center px-g2 hover:text-fg sm:min-h-8 sm:min-w-8"
            href={REPO}
            target="_blank"
            rel="noreferrer"
            aria-label={t("layout.githubNewTab")}
            title={t("layout.github")}
          >
            <Icon name="github" />
          </a>
          <LanguageMenu label={t("layout.language")} />
        </nav>
      </div>
    </footer>
  );
};
