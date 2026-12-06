/**
 * @file src/components/features/behavioral/about.tsx
 * @desc What the behavioral answer check looks at, and the sources behind the questions.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { LINK_QUIET, Panel, TermList } from "@/components/ui";
import { BEHAVIORAL_CHECKS } from "@/const/behavioral";
import { SOURCES } from "@/lib/behavioral/questions";

/**
 * Two panels under the practice area: the checks and the question sources.
 */
export const BehavioralAbout = () => (
  <div className="mt-g6 grid gap-g5 lg:grid-cols-2">
    <Panel title="what the check looks at">
      <TermList rows={BEHAVIORAL_CHECKS} grid="sm:grid-cols-[11ch_minmax(0,1fr)]" />
      <p className="mt-g3 max-w-prose text-muted text-xs">
        Hedging and blame are flagged without points: no study sets a cut-off. The check reads
        words, not meaning, so a good score is a floor, not a pass.
      </p>
    </Panel>
    <Panel title="sources" aside={SOURCES.length}>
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
            <span className="block text-muted text-xs">{s.used}</span>
          </li>
        ))}
      </ul>
    </Panel>
  </div>
);
