import Link from "next/link";

const LINK = "inline-flex min-h-10 items-center px-2 underline-offset-4 hover:text-fg hover:underline sm:min-h-8";
const REPO = "https://github.com/dokimasia-cv/dokimasia";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-line text-xs text-muted">
      <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p>Your resume stays in this browser. Open source, <a className="underline-offset-4 hover:underline" href={`${REPO}/blob/main/LICENSE`} target="_blank" rel="noreferrer">MIT</a>.</p>
        <nav aria-label="Footer" className="-mx-2 flex">
          <Link className={LINK} href="/ats/">ats</Link>
          <Link className={LINK} href="/certs/">certs</Link>
          <Link className={LINK} href="/sources/">sources</Link>
          <Link className={LINK} href="/privacy/">privacy</Link>
          <Link className={LINK} href="/terms/">terms</Link>
          <a className={LINK} href={REPO} target="_blank" rel="noreferrer">github ↗</a>
        </nav>
      </div>
    </footer>
  );
}
