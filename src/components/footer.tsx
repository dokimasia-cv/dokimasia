import Link from "next/link";

const LINK =
  "inline-flex min-h-10 items-center px-g2 underline-offset-4 hover:text-fg hover:underline sm:min-h-8";
const REPO = "https://github.com/dokimasia-cv/dokimasia";

export function Footer() {
  return (
    <footer className="mt-g7 border-line border-t text-muted text-xs">
      <div className="mx-auto flex max-w-6xl flex-col gap-g1 px-g4 py-g4 sm:flex-row sm:items-center sm:justify-between">
        <p>
          Your resume stays in this browser. Open source,{" "}
          <a
            className="underline-offset-4 hover:underline"
            href={`${REPO}/blob/main/LICENSE`}
            target="_blank"
            rel="noreferrer"
          >
            MIT
          </a>
          .
        </p>
        <nav aria-label="Footer" className="-mx-g2 flex">
          <Link className={LINK} href="/ats/">
            ats
          </Link>
          <Link className={LINK} href="/certs/">
            certs
          </Link>
          <Link className={LINK} href="/sources/">
            sources
          </Link>
          <Link className={LINK} href="/privacy/">
            privacy
          </Link>
          <Link className={LINK} href="/terms/">
            terms
          </Link>
          <a className={LINK} href={REPO} target="_blank" rel="noreferrer">
            github ↗
          </a>
        </nav>
      </div>
    </footer>
  );
}
