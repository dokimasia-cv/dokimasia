/**
 * @file src/components/features/editor/editor.tsx
 * @desc The edit tab: the resume form, the PDF preview, fixes, template settings and undo, wired
 *       together.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import {
  PRESETS,
  presetsFor,
  ResumePdf,
  type Template,
  templateMeta,
  templateOf,
} from "@dokimasia/render";
import { pdf } from "@react-pdf/renderer";
import {
  useCallback,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Alert, Badge, Button, HINT, LABEL, Panel, Select, useToast } from "@/components/ui";
import { applyFixes } from "@/lib/edit/fixes";
import { publicCopy } from "@/lib/edit/public-copy";
import { tidy } from "@/lib/edit/tidy";
import { type GradeResult, grade } from "@/lib/grade";
import { isRegion, maxPages, REGIONS } from "@/lib/grade/region";
import { wordCount } from "@/lib/grade/text";
import { download, slug } from "@/lib/render/download";
import { toMarkdown, toPlainText } from "@/lib/render/markdown";
import type { DocType, Region, Resume } from "@/lib/resume/types";
import { cx } from "@/lib/utils/cx";
import { countUnder, type EditorHelp, HelpContext, indexFindings } from "./context";
import { FixPanel } from "./fix-panel";
import { ResumeForm } from "./form";
import { clearJump, focusPath, focusSoon, onJump, pendingJump } from "./jump";
import { PasteImport } from "./paste-import";
import { Preview } from "./preview";
import { TemplatePanel } from "./template-panel";
import { useHistory } from "./use-history";

type Props = {
  resume: Resume;
  onChange: (r: Resume) => void;
  /** The shell's grade, which also carries spelling and PDF layout findings. Without it the editor grades on its own. */
  result?: GradeResult | null;
  /** Default to the values stored in the resume's meta. */
  region?: Region;
  docType?: DocType;
  /** The uploaded PDF, if kept, and whether the content still matches it. */
  original?: Blob;
  unedited?: boolean;
};

/**
 * Count the words in the parts of a resume that print, for the page estimate.
 * @param r - the resume
 * @returns the word count
 */
const words = (r: Resume): number => {
  const parts: (string | undefined)[] = [r.basics.label, r.basics.summary];
  for (const w of r.work ?? [])
    for (const e of [w, ...(w.engagements ?? [])])
      parts.push(e.position, e.name, e.summary, ...(e.highlights ?? []));
  for (const p of r.projects ?? [])
    parts.push(p.name, p.description, ...(p.keywords ?? []), ...(p.highlights ?? []));
  for (const s of r.skills ?? []) parts.push(s.name, ...(s.keywords ?? []));
  for (const e of r.education ?? []) parts.push(e.institution, e.studyType, e.area);
  for (const v of r.volunteer ?? [])
    parts.push(v.position, v.organization, v.summary, ...(v.highlights ?? []));
  return wordCount(parts.filter(Boolean).join(" "));
};

const VIEWS = ["form", "preview"] as const;
type TextField = HTMLInputElement | HTMLTextAreaElement;

/**
 * Renders the edit tab. Loaded only there, so react-pdf stays out of the grader bundle.
 * @param props - the resume, change handler, optional grade, region, document type and the uploaded
 *   original
 */
const Editor = ({
  resume: saved,
  onChange,
  result,
  region: regionProp,
  docType: docTypeProp,
  original,
  unedited,
}: Props) => {
  const toast = useToast();
  const root = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState(0);
  const [view, setView] = useState<(typeof VIEWS)[number]>("form");
  const [isPublic, setPublic] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [said, setSaid] = useState("");
  // `resume` is the editor's own copy, a keystroke ahead of the one the shell has saved and graded.
  const {
    current: resume,
    update,
    replace,
    undo,
    redo,
    undoSteps,
    redoSteps,
  } = useHistory(saved, onChange);

  const meta = resume.meta?.dokimasia;
  const region = regionProp ?? (isRegion(meta?.region) ? meta.region : "us");
  const docType: DocType = docTypeProp ?? (meta?.docType === "cv" ? "cv" : "resume");

  // Typing stays ahead of everything derived from the text: grading, the word count and the PDF.
  const deferred = useDeferredValue(resume);
  const own = useMemo(
    () =>
      result === undefined
        ? grade(deferred, { region, docType, stage: deferred.meta?.dokimasia?.stage })
        : null,
    [result, deferred, region, docType],
  );
  const graded = result ?? own;
  const printed = useMemo(() => tidy(deferred), [deferred]);
  const count = useMemo(() => words(deferred), [deferred]);

  const fix = useCallback(
    (id: string, paths?: string[]) => {
      let n = 0;
      update((r) => {
        const out = applyFixes(r, [id], paths);
        n = out.changes.length;
        return out.resume;
      }, true);
      toast(
        n ? `fixed ${n} ${n === 1 ? "place" : "places"}. undo brings it back` : "nothing to fix",
      );
    },
    [update, toast],
  );
  const help = useMemo<EditorHelp>(() => {
    const map = indexFindings(graded);
    return { at: (path) => map.get(path) ?? [], under: (path) => countUnder(map, path), fix };
  }, [graded, fix]);

  // "edit" on a finding: entries on the way open themselves first, then the field takes focus.
  useEffect(() => {
    const go = () => {
      const path = pendingJump();
      if (!path) return;
      setView("form");
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (root.current && focusPath(root.current, path)) clearJump();
        }),
      );
    };
    go();
    return onJump(go);
  }, []);

  // Undo and redo replace the text under the caret, which would send the caret to the end of the field.
  const caret = useRef<{ el: TextField; before: string } | null>(null);
  useLayoutEffect(() => {
    const c = caret.current;
    if (!c) return;
    caret.current = null;
    const { el, before } = c;
    if (!el.isConnected) {
      // The field itself was undone away. Land on the nearest thing that is still there.
      if (root.current && el.dataset.path) focusPath(root.current, el.dataset.path, false);
      return;
    }
    const after = el.value;
    if (after === before || el.type === "email") return;
    let tail = 0;
    while (
      tail < after.length &&
      tail < before.length &&
      after[after.length - 1 - tail] === before[before.length - 1 - tail]
    )
      tail++;
    el.setSelectionRange(after.length - tail, after.length - tail);
  });

  const step = (back: boolean) => {
    const el = document.activeElement;
    if (
      (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) &&
      root.current?.contains(el)
    )
      caret.current = { el, before: el.value };
    const left = (back ? undoSteps : redoSteps) - 1;
    if (!(back ? undo() : redo())) {
      caret.current = null;
      setSaid(back ? "Nothing to undo." : "Nothing to redo.");
      return;
    }
    setSaid(`${back ? "Undone" : "Redone"}. ${left} more to ${back ? "undo" : "redo"}.`);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    // Fields that keep their own text (the paste box, a half-typed date) keep the browser's undo.
    if (
      !(e.metaKey || e.ctrlKey) ||
      e.altKey ||
      (e.target as HTMLElement).closest("[data-native-undo]")
    )
      return;
    const key = e.key.toLowerCase();
    if (key !== "z" && key !== "y") return;
    // The form's text lives in the history, so the browser's own undo would fight it. Always take the key.
    e.preventDefault();
    step(!(key === "y" || e.shiftKey));
  };

  const template = templateOf(resume);
  const applyTemplate = async (t: Template) => {
    const ref = await templateMeta(t);
    update(
      (r) => ({ ...r, meta: { ...r.meta, dokimasia: { ...r.meta?.dokimasia, template: ref } } }),
      true,
    );
  };
  const pickTemplate = (id: string) => {
    if (Object.hasOwn(PRESETS, id)) void applyTemplate(PRESETS[id]);
  };

  const name = slug(resume.basics.name);
  // What every export writes: the tidied resume, minus phone and street address for a public copy.
  const out = () => (isPublic ? publicCopy(tidy(resume)) : tidy(resume));
  const save = (data: Blob, ext: string) => {
    const file = `${name}_${docType === "cv" ? "cv" : "resume"}${isPublic ? "_public" : ""}.${ext}`;
    download(data, file);
    toast(`saved ${file}`);
  };
  const exportPdf = async () => {
    setExporting(true);
    setError("");
    try {
      save(await pdf(<ResumePdf resume={out()} />).toBlob(), "pdf");
    } catch (e) {
      setError(`Could not make the PDF: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setExporting(false);
    }
  };

  const empty =
    !resume.work?.length &&
    !resume.education?.length &&
    !resume.projects?.length &&
    !resume.skills?.length;
  const target = maxPages(REGIONS[region], graded?.stage ?? "early", docType);
  const over = pages > target;

  return (
    <HelpContext.Provider value={help}>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: catches the editor shortcuts as they bubble up from the fields inside. */}
      <div ref={root} className="min-w-0" onKeyDown={onKeyDown}>
        <div
          role="toolbar"
          aria-label="Editor"
          className="flex flex-wrap items-center gap-x-g4 gap-y-g3 border-line border-b pb-g4"
        >
          <div className="flex gap-g2">
            <Button
              aria-disabled={!undoSteps || undefined}
              aria-keyshortcuts="Control+Z Meta+Z"
              title="Ctrl or Cmd + Z"
              onClick={() => step(true)}
            >
              undo
            </Button>
            <Button
              aria-disabled={!redoSteps || undefined}
              aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z Control+Y"
              title="Shift + Ctrl or Cmd + Z"
              onClick={() => step(false)}
            >
              redo
            </Button>
          </div>
          <FixPanel
            resume={resume}
            onApply={(next, n) => {
              replace(next);
              toast(`applied ${n} ${n === 1 ? "fix" : "fixes"}. undo brings them back`);
            }}
          />
          <p className="flex flex-wrap items-center gap-x-g2 text-muted text-xs">
            <span className="tabular-nums">
              {count} {count === 1 ? "word" : "words"}
            </span>
            {pages > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {pages} {pages === 1 ? "page" : "pages"}
                </span>
                <Badge tone={over ? "warn" : "muted"}>
                  {over ? `over the ${target} page target` : `within the ${target} page target`}
                </Badge>
              </>
            )}
          </p>
          <label className="flex items-center gap-g2 sm:ml-auto">
            <span className={LABEL}>{docType === "cv" ? "cv template" : "resume template"}</span>
            <Select value={template.id} onChange={(e) => pickTemplate(e.target.value)}>
              {template.id === "custom" && <option value="custom">{template.name}</option>}
              {presetsFor(docType).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </label>
          <fieldset aria-label="Export" className="flex min-w-0 flex-wrap items-center gap-g2">
            <span className={LABEL}>export</span>
            {original && !isPublic && (
              <Button
                onClick={() => save(original, "pdf")}
                title={
                  unedited
                    ? "The PDF you uploaded, with its own formatting"
                    : "The PDF you uploaded, without your edits since"
                }
              >
                {unedited ? "original pdf" : "original (before edits)"}
              </Button>
            )}
            <Button busy={exporting} onClick={exportPdf}>
              {original && !isPublic ? "template pdf" : "pdf"}
            </Button>
            <Button
              onClick={() => save(new Blob([toMarkdown(out())], { type: "text/markdown" }), "md")}
            >
              markdown
            </Button>
            <Button
              onClick={() =>
                save(
                  new Blob([JSON.stringify(out(), null, 2)], { type: "application/json" }),
                  "json",
                )
              }
            >
              json
            </Button>
            <Button
              title="Plain text with no markup, for application forms that ask you to paste your resume"
              onClick={() =>
                void navigator.clipboard.writeText(toPlainText(out())).then(
                  () => toast("copied as plain text"),
                  () => save(new Blob([toPlainText(out())], { type: "text/plain" }), "txt"),
                )
              }
            >
              copy text
            </Button>
            <label
              className="flex min-h-10 cursor-pointer items-center gap-g2 text-xs sm:min-h-0"
              title="Leaves out your phone number and street address, for a copy you post where anyone can read it"
            >
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setPublic(e.target.checked)}
              />
              public copy <span className="text-muted">(no phone or street)</span>
            </label>
          </fieldset>
        </div>
        <TemplatePanel
          template={template}
          docType={docType}
          original={original}
          onChange={(t) => void applyTemplate(t)}
        />
        <p role="status" className="sr-only">
          {said}
        </p>
        <Alert className="mt-g3">{error}</Alert>

        <fieldset aria-label="Show" className="mt-g4 flex min-w-0 text-xs lg:hidden">
          {VIEWS.map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              className={cx(
                "min-h-10 flex-1 cursor-pointer border px-g3",
                view === v
                  ? "border-fg bg-fg text-bg"
                  : "border-line text-muted hover:border-fg hover:text-fg",
              )}
              onClick={() => setView(v)}
            >
              {v}
            </button>
          ))}
        </fieldset>

        <div className="mt-g5 grid min-w-0 gap-g5 lg:mt-g5 lg:grid-cols-2">
          <div className={cx("min-w-0 space-y-g5 lg:block", view !== "form" && "hidden")}>
            {empty && (
              <Panel title="start">
                <p className={HINT}>
                  Fill in the form below, or paste the text of a resume you already have and fix up
                  what the parser read.
                </p>
                <div className="mt-g2">
                  <PasteImport
                    open
                    onImport={(next) => {
                      replace(next);
                      focusSoon(['[data-path="basics.name"]']);
                      toast("read the pasted text. check each section");
                    }}
                  />
                </div>
              </Panel>
            )}
            <ResumeForm resume={resume} update={update} />
          </div>
          <Preview
            resume={printed}
            onPages={setPages}
            className={cx(
              "lg:sticky lg:top-16 lg:block lg:self-start",
              view !== "preview" && "hidden",
            )}
          />
        </div>
      </div>
    </HelpContext.Provider>
  );
};

export default Editor;
