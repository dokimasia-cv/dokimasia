import { RULES } from "@/lib/grade";

const ORDER = ["ats", "professionalism", "personality", "hirability", "larp", "flag"] as const;

export function HowWeGrade() {
  return (
    <details>
      <summary className="cursor-pointer text-muted">how we grade ({RULES.length} rules)</summary>
      <div className="mt-3 space-y-4">
        {ORDER.map((score) => (
          <div key={score}>
            <h3 className="text-muted">{score === "flag" ? "flags (never scored)" : score}</h3>
            <ul className="mt-1 space-y-1">
              {RULES.filter((r) => r.meta.score === score).map((r) => (
                <li key={r.meta.id}>
                  {r.meta.title}
                  <span className="block text-xs text-muted">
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
