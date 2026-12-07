/**
 * @file src/components/features/oa/session-steps.tsx
 * @desc Panel listing the steps of an OA practice session.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { Panel } from "@/components/ui";
import { useT } from "@/i18n/client";
import { STAGES } from "@/lib/oa/attempt";

/**
 * Numbered list of session steps, each with one line on what happens.
 */
export const SessionSteps = () => {
  const t = useT("oa", "steps");
  const to = useT("oa");
  return (
    <Panel title={t("title")}>
      <ol className="space-y-g2">
        {STAGES.map((s, i) => (
          <li key={s} className="grid grid-cols-[2ch_minmax(0,1fr)] gap-x-g3">
            <span className="text-muted tabular-nums" aria-hidden="true">
              {i + 1}
            </span>
            <span>
              {to(`stageNames.${s}`)}
              <span className="block text-muted text-xs">{t(`items.${s}`)}</span>
            </span>
          </li>
        ))}
      </ol>
    </Panel>
  );
};
