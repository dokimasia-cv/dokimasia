// Frame for the privacy and terms pages. Typography comes from mdx-components.
export function LegalShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
      <article className="max-w-prose">{children}</article>
    </main>
  );
}
