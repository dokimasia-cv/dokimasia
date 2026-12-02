// Bordered section with its title set into the top edge: "┌ title".
// `aside` sits on the same edge at the right, for a count or a small control.
export function Panel({ title, children, className = "", aside }: { title: string; children: React.ReactNode; className?: string; aside?: React.ReactNode }) {
  return (
    <section className={`relative min-w-0 border border-line px-4 pb-4 pt-6 sm:px-5 sm:pb-5 ${className}`}>
      <h2 className="absolute -top-3 left-3 bg-bg px-1 leading-6 text-muted">
        <span aria-hidden="true">┌ </span>
        {title}
      </h2>
      {aside && <div className="absolute -top-3 right-3 bg-bg px-1 leading-6 text-muted">{aside}</div>}
      {children}
    </section>
  );
}
