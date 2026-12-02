export function Panel({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`relative border border-line p-4 pt-5 ${className}`}>
      <h2 className="absolute -top-2.5 left-3 bg-bg px-1 text-muted">┌ {title}</h2>
      {children}
    </section>
  );
}
