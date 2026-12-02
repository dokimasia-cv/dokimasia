import Link from "next/link";

const LINK = "hover:text-fg";

export function Footer() {
  return (
    <footer className="mx-auto mt-16 max-w-6xl border-t border-line px-4 py-6 text-xs text-muted">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p>└ offerready · free and open source · nothing leaves your browser</p>
        <nav className="flex flex-wrap gap-4">
          <Link className={LINK} href="/">home</Link>
          <Link className={LINK} href="/privacy/">privacy</Link>
          <Link className={LINK} href="/terms/">terms</Link>
          <a className={LINK} href="https://github.com/offerready/offerready" target="_blank" rel="noreferrer">source ↗</a>
          <a className={LINK} href="https://github.com/offerready/offerready/blob/main/LICENSE" target="_blank" rel="noreferrer">MIT</a>
        </nav>
      </div>
    </footer>
  );
}
