// Bordered section with its title set into the top edge: "┌ title".
// `aside` sits on the same edge at the right, for a count or a small control.
export function Panel({
  title,
  children,
  className = "",
  aside,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
  aside?: React.ReactNode;
}) {
  return (
    <section
      className={`relative min-w-0 border border-line px-g4 pt-g5 pb-g4 sm:px-g4 sm:pb-g4 ${className}`}
    >
      <h2 className="absolute -top-3 left-3 bg-bg px-g1 text-muted leading-6">
        <span aria-hidden="true">┌ </span>
        {title}
      </h2>
      {aside && (
        <div className="absolute -top-3 right-3 bg-bg px-g1 text-muted leading-6">{aside}</div>
      )}
      {children}
    </section>
  );
}
