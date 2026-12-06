/**
 * @file src/components/features/oa/session-steps.tsx
 * @desc Panel listing the steps of an OA practice session.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { Panel } from "@/components/ui";
import { OA_STEPS } from "@/const/oa";

/**
 * Numbered list of session steps, each with one line on what happens.
 */
export const SessionSteps = () => (
  <Panel title="a session, step by step">
    <ol className="space-y-g2">
      {OA_STEPS.map((s, i) => (
        <li key={s.name} className="grid grid-cols-[2ch_minmax(0,1fr)] gap-x-g3">
          <span className="text-muted tabular-nums" aria-hidden="true">
            {i + 1}
          </span>
          <span>
            {s.name}
            <span className="block text-muted text-xs">{s.text}</span>
          </span>
        </li>
      ))}
    </ol>
  </Panel>
);
