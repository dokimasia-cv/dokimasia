"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "./theme-toggle";

const NAV = [
  { href: "/", label: "resume" },
  { href: "/oa/", label: "oa practice" },
  { href: "/behavioral/", label: "behavioral" },
] as const;

const ITEM =
  "inline-flex min-h-10 items-center px-g2 text-muted transition-colors duration-100 hover:text-fg";

export function Header() {
  const path = usePathname() ?? "/";
  const active = (href: string) =>
    href === "/" ? path === "/" : path.startsWith(href.replace(/\/$/, ""));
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
          dokimasia
        </Link>
        <nav
          aria-label="Primary"
          className="order-last -mt-g1 -ml-g2 flex w-full sm:order-none sm:mt-0 sm:ml-0 sm:w-auto"
        >
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={active(n.href) ? "page" : undefined}
              className={`${ITEM} aria-[current=page]:text-fg aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:decoration-accent aria-[current=page]:underline-offset-[6px]`}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="-mr-g2 ml-auto flex items-center">
          <ThemeToggle className={`${ITEM} cursor-pointer gap-[1ch]`} />
          <a
            className={ITEM}
            href="https://github.com/dokimasia-cv/dokimasia"
            target="_blank"
            rel="noreferrer"
          >
            source<span aria-hidden="true">&nbsp;↗</span>
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
      </div>
    </header>
  );
}
