/**
 * @file src/components/features/grade/grade-view.tsx
 * @desc The grade tab: grading options, scores, findings, path to 100, flags and the extra views, for the open
 *       resume.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { useRef, useState } from "react";
import { requestJump } from "@/components/features/editor/jump";
import { AtsView } from "@/components/features/grade/ats-view";
import { Findings, Flags } from "@/components/features/grade/findings";
import { PathTo100 } from "@/components/features/grade/path";
import { HowWeGrade } from "@/components/features/grade/rules";
import { Scores } from "@/components/features/grade/scores";
import { SkimView } from "@/components/features/grade/skim";
import { Alert, Button, HINT, Panel, Textarea, useToast } from "@/components/ui";
import { useT } from "@/i18n/client";
import { applyFixes } from "@/lib/edit/fixes";
import { type Finding, type GradeResult, RULES } from "@/lib/grade";
import { download, slug } from "@/lib/render/download";
import type { DocType, Resume } from "@/lib/resume/types";
import { parseResumeJson } from "@/lib/resume/validate";
import { cx } from "@/lib/utils/cx";

const SHOW = ["all", "issues", "wins"] as const;

/**
 * Renders the full grade report for a resume.
 * @param props - the resume, its grade, document type, the uploaded original, handlers for change
 *   and edit, extra controls and the export flags
 */
export const GradeView = ({
  resume,
  result,
  docType = "resume",
  original,
  onChange,
  controls,
  onEdit,
  exportFailed,
}: {
  resume: Resume;
  docType?: DocType /** The uploaded PDF, if kept. */;
  original?: Blob;
  result: GradeResult;
  onChange: (r: Resume) => void;
  controls?: React.ReactNode;
  onEdit?: () => void /** The export could not be rendered or read, so ATS stays n/a. */;
  exportFailed?: boolean;
}) => {
  const toast = useToast();
  const [json, setJson] = useState(() => JSON.stringify(resume, null, 2));
  const [synced, setSynced] = useState(resume);
  const [error, setError] = useState("");
  const tc = useT("common");
  const t = useT("grade", "view");
  const [show, setShow] = useState<(typeof SHOW)[number]>("all");
  const list = useRef<HTMLDivElement>(null);

  // Keep the textarea in step when the resume changes elsewhere (editor, library).
  if (resume !== synced) {
    setSynced(resume);
    setJson(JSON.stringify(resume, null, 2));
  }

  const fix = (f: Finding) => {
    if (!f.fix) return;
    const { resume: next, changes } = applyFixes(resume, [f.fix], f.paths);
    onChange(next);
    toast(t("fixed", { n: changes.length }));
    // The finding and its button go away with the fix. Keep the keyboard in the list.
    requestAnimationFrame(() => document.activeElement === document.body && list.current?.focus());
  };

  // Opens the edit tab on the field the finding points at.
  const jump =
    onEdit &&
    ((f: Finding) => {
      requestJump(f.path);
      onEdit();
    });

  const regrade = () => {
    const parsed = parseResumeJson(json);
    if (parsed.ok) {
      setError("");
      onChange(parsed.resume);
      toast(t("regraded"));
    } else setError(tc.msg(parsed.error));
  };

  const fileName = `${slug(resume.basics.name)}_resume.json`;

  return (
    <div className="space-y-g5">
      {/* The grading options come first: every score below depends on them. */}
      {controls}
      <div className="grid gap-g5 lg:grid-cols-[21rem_minmax(0,1fr)]">
        <div className="space-y-g5 lg:sticky lg:top-16 lg:max-h-[calc(100vh-5rem)] lg:self-start lg:overflow-y-auto lg:pt-g3">
          <Panel title={t("scores")}>
            <Scores result={result} exportFailed={exportFailed} />
          </Panel>
        </div>

        <div className="min-w-0 space-y-g5 lg:pt-g3">
          <Panel title={t("findings")}>
            <fieldset
              aria-label={t("showLabel")}
              className="mb-g4 flex min-w-0 flex-wrap items-center gap-x-g1 gap-y-g2 text-xs"
            >
              <span className="mr-g2 text-muted">{t("show")}</span>
              {SHOW.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={show === s}
                  className={cx(
                    "min-h-10 cursor-pointer border px-g3 sm:min-h-7",
                    show === s
                      ? "border-fg bg-fg text-bg"
                      : "border-line text-muted hover:border-fg hover:text-fg",
                  )}
                  onClick={() => setShow(s)}
                >
                  {t(`showOptions.${s}`)}
                </button>
              ))}
            </fieldset>
            <div data-show={show} ref={list} tabIndex={-1}>
              <Findings result={result} onFix={fix} onJump={jump} />
            </div>
          </Panel>
          <Panel title={t("path")}>
            <PathTo100 result={result} docType={docType} onFix={fix} onJump={jump} />
          </Panel>
          <Panel
            title={t("flags")}
            aside={<span className="tabular-nums">{result.flags.length}</span>}
          >
            <Flags flags={result.flags} onJump={jump} />
          </Panel>
          {/* Reference material, closed until asked for. */}
          <Panel title={t("more")}>
            <details className="border-line border-b pb-g3">
              <summary className="disclosure flex min-h-10 items-center sm:min-h-8">
                {t("skim")}
              </summary>
              <div className="mt-g3">
                <SkimView resume={resume} />
              </div>
            </details>
            <details className="border-line border-b py-g3">
              <summary className="disclosure flex min-h-10 items-center sm:min-h-8">
                {t("ats")}
              </summary>
              <div className="mt-g3">
                <AtsView key={original ? "pdf" : "none"} resume={resume} original={original} />
              </div>
            </details>
            <details className="border-line border-b py-g3">
              <summary className="disclosure flex min-h-10 items-center sm:min-h-8">
                {t("how", { n: RULES.length })}
              </summary>
              <div className="mt-g3">
                <HowWeGrade />
              </div>
            </details>
            <details className="pt-g3">
              <summary className="disclosure flex min-h-10 items-center sm:min-h-8">
                {t("json", { n: json.split("\n").length })}
              </summary>
              <p className={cx(HINT, "mt-g3")}>{t("jsonHint")}</p>
              <Textarea
                aria-label={t("jsonLabel")}
                className="mt-g3 h-80 text-xs! leading-normal!"
                spellCheck={false}
                value={json}
                onChange={(e) => setJson(e.target.value)}
              />
              <Alert className="mt-g2">{error}</Alert>
              <div className="mt-g3 flex flex-wrap gap-g2">
                <Button onClick={regrade}>{t("regrade")}</Button>
                <Button
                  onClick={() => {
                    download(new Blob([json], { type: "application/json" }), fileName);
                    toast(t("saved", { file: fileName }));
                  }}
                >
                  {t("download")}
                </Button>
              </div>
            </details>
          </Panel>
        </div>
      </div>
    </div>
  );
};
