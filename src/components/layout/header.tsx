/**
 * @file src/components/layout/header.tsx
 * @desc Site header: wordmark, the three tools, and the theme toggle.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { PRIMARY_NAV } from "@/const/nav";
import { Link } from "@/i18n/navigation";
import { usePathname } from "@/i18n/use-pathname";
import { ThemeToggle } from "./theme-toggle";

/** Shared look of header links and the toggle. */
const ITEM =
  "inline-flex min-h-10 items-center px-g2 text-muted transition-colors duration-100 hover:text-fg";

/**
 * Whether a nav link is the current page. Home matches only itself; others match their subtree.
 * @param path - current pathname
 * @param href - the link's href
 */
const isActive = (path: string, href: string): boolean =>
  href === "/" ? path === "/" : path.startsWith(href.replace(/\/$/, ""));

/**
 * Top bar on every page. The current tool is marked with aria-current. The pathname comes without the locale.
 * @param props.nav - translated nav strings: `label` for the landmark and one per PRIMARY_NAV key
 */
export const Header = ({ nav }: { nav: Record<string, string> }) => {
  const path = usePathname();
  const t = (k: string): string => nav[k] ?? k;
  return (
    <header className="border-line border-b">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-g4 px-g4 sm:gap-x-g5">
        <Link
          href="/"
          className="-ml-g2 inline-flex min-h-12 items-center px-g2 font-semibold tracking-tight"
        >
          <span aria-hidden="true" className="mr-[1ch] font-normal text-muted">
            ┌
          </span>
          {/* i18n-ignore: the product name */}
          dokimasia
        </Link>
        <nav
          aria-label={t("label")}
          className="order-last -mt-g1 -ml-g2 flex w-full flex-wrap sm:order-none sm:mt-0 sm:ml-0 sm:w-auto"
        >
          {PRIMARY_NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={isActive(path, n.href) ? "page" : undefined}
              className={`${ITEM} aria-[current=page]:text-fg aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:decoration-accent aria-[current=page]:underline-offset-[6px]`}
            >
              {t(n.key)}
            </Link>
          ))}
        </nav>
        <div className="-mr-g2 ml-auto flex items-center">
          <ThemeToggle className={`${ITEM} cursor-pointer gap-[1ch]`} />
        </div>
      </div>
    </header>
  );
};
