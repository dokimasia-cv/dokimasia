import Link from "next/link";
import { cite, studiesFor } from "@/data/studies";
import { RULES } from "@/lib/grade";
import { GuideLinks } from "./guide-links";
import type { RuleGroup } from "@/lib/grade/rules";

// By topic, so a reader can find "everything about dates" in one place.
export const GROUPS: [RuleGroup, string][] = [
  ["ats", "ats and layout"],
  ["contact", "contact and links"],
  ["dates", "dates and timeline"],
  ["bullets", "bullets and writing"],
  ["skills", "skills"],
  ["structure", "structure and sections"],
  ["consistency", "consistency"],
  ["certs", "certifications"],
  ["summary", "summary and identity"],
  ["region", "region norms"],
  ["honesty", "honesty"],
];

export function HowWeGrade() {
  return (
    <details>
      <summary className="disclosure flex min-h-10 items-center sm:min-h-0">how we grade ({RULES.length} rules)</summary>
      <div className="mt-4 space-y-6">
        <p className="text-xs text-muted">
          Points per rule and the studies behind them are on the <Link href="/rules/" className="underline underline-offset-2">rule list</Link>.
        </p>
        {GROUPS.map(([group, label]) => {
          const rules = RULES.filter((r) => r.meta.group === group);
          if (!rules.length) return null;
          return (
            <div key={group}>
              <h3 className="flex items-baseline gap-3 border-b border-line pb-1 font-semibold">
                {label}
                <span className="text-xs font-normal tabular-nums text-muted">{rules.length}</span>
              </h3>
              <GuideLinks group={group} />
              <ul className="mt-2 space-y-2.5">
                {rules.map((r) => (
                  <li key={r.meta.id} className="max-w-prose">
                    {r.meta.title}
                    <span className="ml-2 text-xs text-muted">{r.meta.score === "flag" ? "flag, never scored" : r.meta.score}</span>
                    <span className="mt-0.5 block text-xs text-muted">
                      {r.meta.why}
                      {r.meta.source && ` (${r.meta.source})`}
                      {studiesFor(r.meta.id).map((st) => (
                        <Link key={st.id} href={`/sources/#${st.id}`} className="ml-1 underline underline-offset-2">
                          {cite(st)}
                        </Link>
                      ))}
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
