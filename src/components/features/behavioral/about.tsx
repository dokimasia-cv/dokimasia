/**
 * @file src/components/features/behavioral/about.tsx
 * @desc What the behavioral answer check looks at, and the sources behind the questions.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { LINK_QUIET, Panel, TermList } from "@/components/ui";
import { BEHAVIORAL_CHECKS } from "@/const/behavioral";
import { useT } from "@/i18n/client";
import { SOURCES } from "@/lib/behavioral/questions";

/**
 * Two panels under the practice area: the checks and the question sources.
 */
export const BehavioralAbout = () => {
  const t = useT("behavioral", "about");
  const tb = useT("behavioral");
  return (
    <div className="mt-g6 grid gap-g5 lg:grid-cols-2">
      <Panel title={t("whatTheCheckLooks")}>
        <TermList
          rows={BEHAVIORAL_CHECKS.map((id) => ({
            name: tb(`checks.${id}.name`),
            text: tb(`checks.${id}.text`),
          }))}
          grid="sm:grid-cols-[11ch_minmax(0,1fr)]"
        />
        <p className="mt-g3 max-w-prose text-muted text-xs">{t("hedgingAndBlameAre")}</p>
      </Panel>
      <Panel title={t("sources")} aside={SOURCES.length}>
        <ul className="space-y-g3 text-sm">
          {SOURCES.map((s) => (
            <li key={s.id}>
              <a className={LINK_QUIET} href={s.url} target="_blank" rel="noreferrer">
                {s.title}
              </a>
              <span className="text-muted">
                {" "}
                · {s.by}
                {s.year ? `, ${s.year}` : ""}
              </span>
              <span className="block text-muted text-xs">{tb.dynamic(`sources.${s.id}`)}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
};
