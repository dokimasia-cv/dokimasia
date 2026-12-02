"use client";

const INPUT = "mt-1 w-full border border-edge bg-field px-2 py-1.5 outline-none focus:border-accent";

export function Field({ label, value, onChange, wide }: { label: string; value?: string; onChange: (v: string | undefined) => void; wide?: boolean }) {
  return (
    <label className={`block ${wide ? "sm:col-span-2" : ""}`}>
      <span className="text-muted">{label}</span>
      <input className={INPUT} value={value ?? ""} onChange={(e) => onChange(e.target.value || undefined)} />
    </label>
  );
}

export function Area({ label, value, onChange, rows = 3 }: { label: string; value?: string; onChange: (v: string | undefined) => void; rows?: number }) {
  return (
    <label className="block sm:col-span-2">
      <span className="text-muted">{label}</span>
      <textarea className={INPUT} rows={rows} value={value ?? ""} onChange={(e) => onChange(e.target.value || undefined)} />
    </label>
  );
}

// One item per line.
export function Lines({ label, value, onChange }: { label: string; value?: string[]; onChange: (v: string[] | undefined) => void }) {
  return (
    <label className="block sm:col-span-2">
      <span className="text-muted">{label} (one per line)</span>
      <textarea
        className={INPUT}
        rows={Math.max(3, (value?.length ?? 0) + 1)}
        value={(value ?? []).join("\n")}
        onChange={(e) => {
          const lines = e.target.value.split("\n");
          onChange(lines.some((l) => l.trim()) ? lines : undefined);
        }}
      />
    </label>
  );
}

// Comma separated.
export function List({ label, value, onChange }: { label: string; value?: string[]; onChange: (v: string[] | undefined) => void }) {
  return (
    <label className="block sm:col-span-2">
      <span className="text-muted">{label} (comma separated)</span>
      <input
        className={INPUT}
        value={(value ?? []).join(", ")}
        onChange={(e) => {
          const items = e.target.value.split(",").map((s) => s.trimStart());
          onChange(items.some((s) => s.trim()) ? items : undefined);
        }}
      />
    </label>
  );
}

const SMALL = "border border-line px-2 text-xs hover:border-fg disabled:opacity-30";

export function Entries<T>({
  title,
  items,
  onChange,
  blank,
  label,
  render,
}: {
  title: string;
  items?: T[];
  onChange: (items: T[] | undefined) => void;
  blank: T;
  label: (item: T) => string;
  render: (item: T, set: (next: T) => void) => React.ReactNode;
}) {
  const list = items ?? [];
  const set = (i: number, next: T) => onChange(list.map((x, j) => (j === i ? next : x)));
  const move = (i: number, d: number) => {
    const next = [...list];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="font-bold">{title}</h3>
        <button type="button" className={SMALL} onClick={() => onChange([...list, blank])}>+ add</button>
      </div>
      {list.map((item, i) => (
        <details key={i} className="border border-line p-2" open={!label(item)}>
          <summary className="flex cursor-pointer items-center justify-between gap-2">
            <span className="truncate">{label(item) || "(new)"}</span>
            <span className="flex shrink-0 gap-1" onClick={(e) => e.preventDefault()}>
              <button type="button" className={SMALL} disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">↑</button>
              <button type="button" className={SMALL} disabled={i === list.length - 1} onClick={() => move(i, 1)} aria-label="Move down">↓</button>
              <button type="button" className={SMALL} onClick={() => onChange(list.filter((_, j) => j !== i).length ? list.filter((_, j) => j !== i) : undefined)} aria-label="Remove">✕</button>
            </span>
          </summary>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">{render(item, (next) => set(i, next))}</div>
        </details>
      ))}
    </section>
  );
}
