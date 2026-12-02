"use client";

import { pdf } from "@react-pdf/renderer";
import { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import { applyFixes } from "@/lib/edit/fixes";
import { grade, type GradeResult } from "@/lib/grade";
import { REGIONS, isRegion, maxPages } from "@/lib/grade/region";
import { wordCount } from "@/lib/grade/text";
import { download, slug } from "@/lib/render/download";
import { toMarkdown } from "@/lib/render/markdown";
import { ClassicPdf } from "@/lib/render/pdf-classic";
import type { DocType, Region, Resume } from "@/lib/resume/types";
import { countUnder, HelpContext, indexFindings, type EditorHelp } from "./context";
import { FixPanel } from "./fix-panel";
import { ResumeForm, tidy } from "./form";
import { PasteImport } from "./paste-import";
import { useHistory } from "./use-history";

const BUTTON = "border border-line px-3 py-1 hover:border-fg focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-40";

type Props = {
  resume: Resume;
  onChange: (r: Resume) => void;
  /** The shell's grade, which also carries spelling and PDF layout findings. Without it the editor grades on its own. */
  result?: GradeResult | null;
  /** Default to the values stored in the resume's meta. */
  region?: Region;
  docType?: DocType;
};

function words(r: Resume): number {
  const parts: (string | undefined)[] = [r.basics.label, r.basics.summary];
  for (const w of r.work ?? []) for (const e of [w, ...(w.engagements ?? [])]) parts.push(e.position, e.name, e.summary, ...(e.highlights ?? []));
  for (const p of r.projects ?? []) parts.push(p.name, p.description, ...(p.keywords ?? []), ...(p.highlights ?? []));
  for (const s of r.skills ?? []) parts.push(s.name, ...(s.keywords ?? []));
  for (const e of r.education ?? []) parts.push(e.institution, e.studyType, e.area);
  for (const v of r.volunteer ?? []) parts.push(v.position, v.organization, v.summary, ...(v.highlights ?? []));
  return wordCount(parts.filter(Boolean).join(" "));
}

// Loaded only on the edit tab, so react-pdf stays out of the grader bundle.
export default function Editor({ resume, onChange, result, region: regionProp, docType: docTypeProp }: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const [pages, setPages] = useState(0);
  const [error, setError] = useState("");
  const { update, replace, undo, redo, canUndo, canRedo } = useHistory(resume, onChange);

  const meta = resume.meta?.offerready;
  const region = regionProp ?? (isRegion(meta?.region) ? meta.region : "us");
  const docType: DocType = docTypeProp ?? (meta?.docType === "cv" ? "cv" : "resume");

  // Typing stays ahead of grading: the grade runs on a deferred copy.
  const deferred = useDeferredValue(resume);
  const own = useMemo(() => (result === undefined ? grade(deferred, { region, docType, stage: deferred.meta?.offerready?.stage }) : null), [result, deferred, region, docType]);
  const graded = result ?? own;

  const fix = useCallback((id: string, paths?: string[]) => update((r) => applyFixes(r, [id], paths).resume, false), [update]);
  const help = useMemo<EditorHelp>(() => {
    const map = indexFindings(graded);
    return { at: (path) => map.get(path) ?? [], under: (path) => countUnder(map, path), fix };
  }, [graded, fix]);

  useEffect(() => {
    let live = true;
    let made: string | null = null;
    const t = setTimeout(async () => {
      try {
        const blob = await pdf(<ClassicPdf resume={tidy(resume)} />).toBlob();
        // Page objects are written uncompressed, so they can be counted in the file itself.
        const count = (await blob.text()).match(/\/Type\s*\/Page\b(?!s)/g)?.length ?? 0;
        if (!live) return;
        made = URL.createObjectURL(blob);
        setUrl(made);
        setPages(count);
        setError("");
      } catch (e) {
        if (live) setError(e instanceof Error ? e.message : String(e));
      }
    }, 500);
    return () => {
      live = false;
      clearTimeout(t);
      if (made) URL.revokeObjectURL(made);
    };
  }, [resume]);

  const name = slug(resume.basics.name);
  const empty = !resume.work?.length && !resume.education?.length && !resume.projects?.length && !resume.skills?.length;
  const target = maxPages(REGIONS[region], graded?.stage ?? "early", docType);
  const count = words(deferred);

  function onKeyDown(e: React.KeyboardEvent) {
    // Fields that keep their own text (the paste box) keep the browser's undo.
    if (!(e.metaKey || e.ctrlKey) || e.altKey || (e.target as HTMLElement).closest("[data-native-undo]")) return;
    const key = e.key.toLowerCase();
    if (key === "z" || key === "y") {
      e.preventDefault();
      if (key === "y" || e.shiftKey) redo();
      else undo();
    }
  }

  return (
    <HelpContext.Provider value={help}>
      <div className="grid gap-6 lg:grid-cols-2" onKeyDown={onKeyDown}>
        <div>
          <div className="mb-4 space-y-2">
            <div className="flex flex-wrap gap-2">
              <button type="button" className={BUTTON} disabled={!canUndo} onClick={undo} title="Ctrl or Cmd + Z">undo</button>
              <button type="button" className={BUTTON} disabled={!canRedo} onClick={redo} title="Shift + Ctrl or Cmd + Z">redo</button>
              <button
                type="button"
                className={BUTTON}
                onClick={async () => download(await pdf(<ClassicPdf resume={tidy(resume)} />).toBlob(), `${name}_resume.pdf`)}
              >
                export pdf
              </button>
              <button type="button" className={BUTTON} onClick={() => download(new Blob([toMarkdown(tidy(resume))], { type: "text/markdown" }), `${name}_resume.md`)}>
                export markdown
              </button>
              <button type="button" className={BUTTON} onClick={() => download(new Blob([JSON.stringify(tidy(resume), null, 2)], { type: "application/json" }), `${name}_resume.json`)}>
                export json
              </button>
            </div>
            <FixPanel resume={resume} onApply={replace} />
            <p className="text-xs text-muted" role="status">
              {count} words
              {pages > 0 && (
                <>
                  {" · "}
                  {pages} {pages === 1 ? "page" : "pages"} in this template, {pages > target ? `over the ${target} page target` : `within the ${target} page target`} for {REGIONS[region].label}
                </>
              )}
            </p>
            {empty && <PasteImport onImport={replace} />}
          </div>
          <ResumeForm resume={resume} update={update} />
        </div>
        <div className="lg:sticky lg:top-4 lg:self-start">
          {error && <p role="alert" className="text-bad">{error}</p>}
          {url ? (
            <iframe title="PDF preview" src={`${url}#toolbar=0&navpanes=0&view=FitH`} className="h-[80vh] w-full border border-line bg-white" />
          ) : (
            <p className="text-muted">rendering preview…</p>
          )}
        </div>
      </div>
    </HelpContext.Provider>
  );
}
