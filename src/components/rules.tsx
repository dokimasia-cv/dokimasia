import { RULES } from "@/lib/grade";

const ORDER = ["ats", "professionalism", "personality", "hirability", "larp", "flag"] as const;

export function HowWeGrade() {
  return (
    <details>
      <summary className="disclosure flex min-h-10 items-center sm:min-h-0">how we grade ({RULES.length} rules)</summary>
      <div className="mt-4 space-y-6">
        {ORDER.map((score) => (
          <div key={score}>
            <h3 className="flex items-baseline gap-3 border-b border-line pb-1 font-semibold">
              {score === "flag" ? "flags (never scored)" : score}
              <span className="text-xs font-normal tabular-nums text-muted">{RULES.filter((r) => r.meta.score === score).length}</span>
            </h3>
            <ul className="mt-2 space-y-2.5">
              {RULES.filter((r) => r.meta.score === score).map((r) => (
                <li key={r.meta.id} className="max-w-prose">
                  {r.meta.title}
                  <span className="mt-0.5 block text-xs text-muted">
                    {r.meta.why}
                    {r.meta.source && ` (${r.meta.source})`}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </details>
  );
}
