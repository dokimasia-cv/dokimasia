import Link from "next/link";

export function LegalShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16">
      <Link href="/" className="text-muted hover:text-fg">← offerready</Link>
      <article className="mt-8">{children}</article>
    </main>
  );
}
