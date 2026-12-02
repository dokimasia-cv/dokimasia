import Link from "next/link";

const LINK = "inline-flex min-h-10 items-center px-2 underline-offset-4 hover:text-fg hover:underline sm:min-h-8";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-line text-xs text-muted">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4">
        <p>
          <span aria-hidden="true">└ </span>
          offerready · free and open source · your resume stays in this browser
        </p>
        <nav aria-label="Footer" className="-mx-2 flex flex-wrap">
          <Link className={LINK} href="/privacy/">privacy</Link>
          <Link className={LINK} href="/terms/">terms</Link>
          <Link className={LINK} href="/sources/">sources</Link>
          <a className={LINK} href="https://github.com/offerready/offerready" target="_blank" rel="noreferrer">source ↗</a>
          <a className={LINK} href="https://github.com/offerready/offerready/blob/main/LICENSE" target="_blank" rel="noreferrer">MIT license ↗</a>
        </nav>
      </div>
    </footer>
  );
}
