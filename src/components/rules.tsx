import { RULES } from "@/lib/grade";
import type { RuleGroup } from "@/lib/grade/rules";

// By topic, so a reader can find "everything about dates" in one place.
const GROUPS: [RuleGroup, string][] = [
  ["ats", "ats and layout"],
  ["contact", "contact and links"],
  ["dates", "dates and timeline"],
  ["bullets", "bullets and writing"],
  ["skills", "skills"],
  ["structure", "structure and sections"],
  ["consistency", "consistency"],
  ["summary", "summary and identity"],
  ["region", "region norms"],
  ["honesty", "honesty"],
];

export function HowWeGrade() {
  return (
    <details>
      <summary className="cursor-pointer text-muted">how we grade ({RULES.length} rules)</summary>
      <div className="mt-3 space-y-4">
        {GROUPS.map(([group, label]) => {
          const rules = RULES.filter((r) => r.meta.group === group);
          if (!rules.length) return null;
          return (
            <div key={group}>
              <h3 className="text-muted">{label} ({rules.length})</h3>
              <ul className="mt-1 space-y-1">
                {rules.map((r) => (
                  <li key={r.meta.id}>
                    {r.meta.title}
                    <span className="ml-2 text-xs text-muted">{r.meta.score === "flag" ? "flag, never scored" : r.meta.score}</span>
                    <span className="block text-xs text-muted">
                      {r.meta.why}
                      {r.meta.source && ` (${r.meta.source})`}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </details>
  );
}
