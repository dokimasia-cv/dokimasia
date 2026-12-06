/**
 * @file src/components/features/grade/skim.tsx
 * @desc The skim view: the resume as a first skim sees it.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { skim } from "@/lib/edit/skim";
import type { Resume } from "@/lib/resume/types";
import { keyed } from "@/lib/utils/keys";

/**
 * Renders the parts eye-tracking says get read, and a count of what gets passed over.
 * @param props - the resume
 */
export const SkimView = ({ resume }: { resume: Resume }) => {
  const s = skim(resume);
  const passed = [
    s.skipped.summary && "the summary",
    s.skipped.bullets && `${s.skipped.bullets} bullets`,
    s.skipped.skills && `${s.skipped.skills} skills`,
    s.skipped.projects && `${s.skipped.projects} projects`,
  ].filter(Boolean);
  return (
    <div className="space-y-g3">
      <p className="max-w-prose text-muted text-xs">
        Recruiters spend about 7 seconds on a first pass. Eye-tracking shows that time goes to the
        name, the latest two titles and companies with their dates, and education (Ladders, 2018).
      </p>
      <div className="border border-line p-g4">
        <p className="font-semibold">{s.name || <span className="text-bad">no name</span>}</p>
        {keyed(s.roles, (r) => `${r.title}|${r.company ?? ""}|${r.dates}`).map(
          ({ key, item: r }) => (
            <p key={key} className="mt-g2 flex flex-wrap justify-between gap-x-g3">
              <span>
                {r.title || <span className="text-bad">no title</span>}
                {r.company && <span className="text-muted">, {r.company}</span>}
              </span>
              <span className="text-muted tabular-nums">
                {r.dates || <span className="text-bad">no dates</span>}
              </span>
            </p>
          ),
        )}
        {s.education && <p className="mt-g2 text-muted">{s.education}</p>}
      </div>
      {passed.length > 0 && (
        <p className="text-muted text-xs">
          Passed over on a skim: {passed.join(", ")}. Make the titles carry what the bullets say.
        </p>
      )}
      {s.gaps.length > 0 && (
        <ul className="space-y-g1 text-bad text-sm">
          {s.gaps.map((g) => (
            <li key={g}>{g}</li>
          ))}
        </ul>
      )}
    </div>
  );
};
