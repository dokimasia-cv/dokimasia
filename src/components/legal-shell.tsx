// Frame for the privacy and terms pages. Typography comes from mdx-components.
export function LegalShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-6xl px-g4 py-g6 sm:py-g7">
      <article className="max-w-prose">{children}</article>
    </main>
  );
}
