import type { Finding } from "@/lib/oa/types";

export const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
export const INPUT = "border border-edge bg-field px-2 py-1 outline-none focus:border-accent";
export const AREA = `${INPUT} block w-full resize-y leading-relaxed`;
export const BUTTON = `border border-edge px-3 py-1 hover:border-fg disabled:opacity-40 disabled:hover:border-edge ${FOCUS}`;
export const PRIMARY = `border border-fg bg-fg px-3 py-1 text-bg hover:opacity-90 disabled:opacity-40 ${FOCUS}`;
export const LINK = `underline decoration-edge underline-offset-4 hover:decoration-fg ${FOCUS}`;

export const scoreClass = (n: number) => (n >= 75 ? "text-good" : n >= 50 ? "text-warn" : "text-bad");

// "[████████░░░░] " style bar. Decorative: pair it with text.
export function Bar({ value, width = 20 }: { value: number; width?: number }) {
  const filled = Math.round(Math.max(0, Math.min(1, value)) * width);
  return (
    <span aria-hidden="true" className="whitespace-nowrap">
      <span>{"█".repeat(filled)}</span>
      <span className="text-line">{"░".repeat(width - filled)}</span>
    </span>
  );
}

export function Check({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <label className="grid cursor-pointer grid-cols-[1.25rem_1fr] gap-2">
      <input type="checkbox" className={`mt-1 accent-[var(--accent)] ${FOCUS}`} checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{children}</span>
    </label>
  );
}

// Same +/− lines as the resume grader.
export function FindingLines({ findings }: { findings: Finding[] }) {
  const sorted = [...findings].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  return (
    <ul className="mt-1 space-y-1">
      {sorted.map((f) => (
        <li key={f.id} className="grid grid-cols-[3.5rem_1fr] gap-2">
          <span className={`tabular-nums ${f.delta === 0 ? "text-muted" : f.delta > 0 ? "text-good" : "text-bad"}`}>{f.delta === 0 ? "·" : `${f.delta > 0 ? "+" : "−"}${Math.abs(f.delta)}`}</span>
          <span>
            {f.message}
            {f.evidence && <span className="block break-words text-xs text-muted">{f.evidence}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
