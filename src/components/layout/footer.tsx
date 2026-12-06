/**
 * @file src/components/layout/footer.tsx
 * @desc Site footer: privacy line, licence, reference pages and the GitHub link.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import Link from "next/link";
import { Icon } from "@/components/ui";
import { FOOTER_NAV } from "@/const/nav";
import { LICENSE_URL, REPO } from "@/const/site";

/** Footer link look; 40px tall on touch screens. */
const LINK =
  "inline-flex min-h-10 items-center px-g2 underline-offset-4 hover:text-fg hover:underline sm:min-h-8";

/**
 * Bottom of every page.
 */
export const Footer = () => (
  <footer className="mt-g7 border-line border-t text-muted text-xs">
    <div className="mx-auto flex max-w-6xl flex-col gap-g1 px-g4 py-g4 sm:flex-row sm:items-center sm:justify-between">
      <p>
        Your resume stays in this browser. Open source,{" "}
        <a
          className="underline-offset-4 hover:underline"
          href={LICENSE_URL}
          target="_blank"
          rel="noreferrer"
        >
          MIT
        </a>
        .
      </p>
      <nav aria-label="Footer" className="-mx-g2 flex items-center">
        {FOOTER_NAV.map((n) => (
          <Link key={n.href} className={LINK} href={n.href}>
            {n.label}
          </Link>
        ))}
        <a
          className="inline-flex min-h-10 min-w-10 items-center justify-center px-g2 hover:text-fg sm:min-h-8 sm:min-w-8"
          href={REPO}
          target="_blank"
          rel="noreferrer"
          aria-label="Source on GitHub (opens in a new tab)"
          title="Source on GitHub"
        >
          <Icon name="github" />
        </a>
      </nav>
    </div>
  </footer>
);
