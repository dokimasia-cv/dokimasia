/**
 * @file src/components/features/grade/rules.tsx
 * @desc The "how we grade" disclosure listing every grading rule by topic.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { LINK_QUIET } from "@/components/ui";
import { cite, studiesFor } from "@/data/studies";
import { Link } from "@/i18n/navigation";
import { RULES } from "@/lib/grade";
import type { RuleGroup } from "@/lib/grade/rules";
import { GuideLinks } from "./guide-links";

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

/**
 * Renders a disclosure with every rule grouped by topic, so a reader can find everything about
 * dates in one place.
 */
export const HowWeGrade = () => {
  return (
    <details>
      <summary className="disclosure flex min-h-10 items-center sm:min-h-0">
        how we grade ({RULES.length} rules)
      </summary>
      <div className="mt-g4 space-y-g5">
        <p className="text-muted text-xs">
          Points per rule and the studies behind them are on the{" "}
          <Link href="/rules/" className={LINK_QUIET}>
            rule list
          </Link>
          .
        </p>
        {GROUPS.map(([group, label]) => {
          const rules = RULES.filter((r) => r.meta.group === group);
          if (!rules.length) return null;
          return (
            <div key={group}>
              <h3 className="flex items-baseline gap-g3 border-line border-b pb-g1 font-semibold">
                {label}
                <span className="font-normal text-muted text-xs tabular-nums">{rules.length}</span>
              </h3>
              <GuideLinks group={group} />
              <ul className="mt-g2 space-y-g3">
                {rules.map((r) => (
                  <li key={r.meta.id} className="max-w-prose">
                    {r.meta.title}
                    <span className="ml-g2 text-muted text-xs">
                      {r.meta.score === "flag" ? "flag, never scored" : r.meta.score}
                    </span>
                    <span className="mt-0.5 block text-muted text-xs">
                      {r.meta.why}
                      {r.meta.source && ` (${r.meta.source})`}
                      {studiesFor(r.meta.id).map((st) => (
                        <Link
                          key={st.id}
                          href={`/sources/#${st.id}`}
                          className="ml-g1 underline underline-offset-2"
                        >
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
};
