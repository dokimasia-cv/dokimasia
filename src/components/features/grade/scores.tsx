/**
 * @file src/components/features/grade/scores.tsx
 * @desc The score list at the top of the grade tab.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { Badge, Meter } from "@/components/ui";
import { SCORE_ROWS } from "@/const/scores";
import { useT } from "@/i18n/client";
import type { GradeResult } from "@/lib/grade";
import { rate } from "./rate";

/**
 * Renders each score with its rating badge and meter, and says when the ATS score comes from the
 * exported PDF or could not be read.
 * @param props - the grade and the export flags
 */
export const Scores = ({
  result,
  fromExport,
  exportFailed,
}: {
  result: GradeResult;
  fromExport?: boolean;
  exportFailed?: boolean;
}) => {
  const t = useT("grade");
  const tc = useT("common");
  return (
    <div>
      <dl className="space-y-g4">
        {SCORE_ROWS.map((key) => {
          const label = t(`scores.${key}.label`);
          const s = result[key];
          if (key === "match" && !s) return null;
          const r = s ? rate(key, s.score) : null;
          return (
            <div key={key}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-g3">
                <dt className="min-w-0">
                  {label}
                  <span className="block text-muted text-xs">
                    {!s
                      ? exportFailed
                        ? t("scores.exportFailed")
                        : t("scores.exportReading")
                      : key === "ats" && fromExport
                        ? t("scores.fromExport")
                        : t(`scores.${key}.hint`)}
                  </span>
                </dt>
                <dd className="flex shrink-0 items-baseline gap-g2">
                  {s && r ? (
                    <>
                      <span className="font-semibold text-lg tabular-nums">{s.score}</span>
                      <Badge tone={r.tone} className="min-w-[6ch] justify-center">
                        {tc(`rating.${r.word}`)}
                      </Badge>
                    </>
                  ) : (
                    <span className="text-muted">{t("scores.none")}</span>
                  )}
                </dd>
              </div>
              {s && r && (
                <Meter
                  className="mt-g2"
                  value={s.score}
                  tone={r.tone}
                  label={t("scores.meter", { label })}
                />
              )}
            </div>
          );
        })}
      </dl>
    </div>
  );
};
