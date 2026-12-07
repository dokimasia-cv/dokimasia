/**
 * @file src/components/features/grade/skim.tsx
 * @desc The skim view: the resume as a first skim sees it.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";
import { useT } from "@/i18n/client";
import { skim } from "@/lib/edit/skim";
import type { Resume } from "@/lib/resume/types";
import { keyed } from "@/lib/utils/keys";

/**
 * Renders the parts eye-tracking says get read, and a count of what gets passed over.
 * @param props - the resume
 */
export const SkimView = ({ resume }: { resume: Resume }) => {
  const t = useT("grade", "skim");
  const tg = useT("grade");
  const s = skim(resume);
  const passed = [
    s.skipped.summary && t("summary"),
    s.skipped.bullets && t("bullets", { n: s.skipped.bullets }),
    s.skipped.skills && t("skills", { n: s.skipped.skills }),
    s.skipped.projects && t("projects", { n: s.skipped.projects }),
  ].filter(Boolean);
  return (
    <div className="space-y-g3">
      <p className="max-w-prose text-muted text-xs">{t("about")}</p>
      <div className="border border-line p-g4">
        <p className="font-semibold">
          {s.name || <span className="text-bad">{t("missingName")}</span>}
        </p>
        {keyed(s.roles, (r) => `${r.title}|${r.company ?? ""}|${r.dates}`).map(
          ({ key, item: r }) => (
            <p key={key} className="mt-g2 flex flex-wrap justify-between gap-x-g3">
              <span>
                {r.title || <span className="text-bad">{t("missingTitle")}</span>}
                {r.company && <span className="text-muted">, {r.company}</span>}
              </span>
              <span className="text-muted tabular-nums">
                {r.dates || <span className="text-bad">{t("missingDates")}</span>}
              </span>
            </p>
          ),
        )}
        {s.education && <p className="mt-g2 text-muted">{s.education}</p>}
      </div>
      {passed.length > 0 && (
        <p className="text-muted text-xs">{t("passed", { list: passed.join(", ") })}</p>
      )}
      {s.gaps.length > 0 && (
        <ul className="space-y-g1 text-bad text-sm">
          {s.gaps.map((g) => (
            <li key={JSON.stringify(g)}>{tg.msg(g)}</li>
          ))}
        </ul>
      )}
    </div>
  );
};
