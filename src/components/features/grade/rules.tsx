/**
 * @file src/components/features/grade/rules.tsx
 * @desc The "how we grade" disclosure listing every grading rule by topic.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";
import { LINK_QUIET } from "@/components/ui";
import { GROUPS } from "@/const/rule-groups";
import { cite, studiesFor } from "@/data/studies";
import { useT } from "@/i18n/client";
import { Link } from "@/i18n/navigation";
import { RULES } from "@/lib/grade";
import { GuideLinks } from "./guide-links";

/**
 * Renders a disclosure with every rule grouped by topic, so a reader can find everything about
 * dates in one place.
 */
export const HowWeGrade = () => {
  const t = useT("grade");
  const tr = useT("rules");
  return (
    <div className="space-y-g5">
      <p className="text-muted text-xs">
        {t.rich("how.about", {
          link: (chunks) => (
            <Link href="/rules/" className={LINK_QUIET}>
              {chunks}
            </Link>
          ),
        })}
      </p>
      {GROUPS.map((group) => {
        const rules = RULES.filter((r) => r.meta.group === group);
        if (!rules.length) return null;
        return (
          <div key={group}>
            <h3 className="gap-g3 border-line pb-g1 flex items-baseline border-b font-semibold">
              {t(`how.groups.${group}`)}
              <span className="text-muted text-xs font-normal tabular-nums">{rules.length}</span>
            </h3>
            <GuideLinks group={group} />
            <ul className="mt-g2 space-y-g3">
              {rules.map((r) => (
                <li key={r.meta.id} className="max-w-prose">
                  {tr.dynamic(`${r.meta.id}.title`)}
                  <span className="ml-g2 text-muted text-xs">
                    {r.meta.score === "flag" ? t("how.flag") : t(`scores.${r.meta.score}.label`)}
                  </span>
                  <span className="text-muted mt-0.5 block text-xs">
                    {tr.dynamic(`${r.meta.id}.why`)}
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
  );
};
