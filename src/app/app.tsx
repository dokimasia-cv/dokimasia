"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { JobPicker } from "@/components/job-picker";
import { Panel } from "@/components/panel";
import { Portfolio } from "@/components/portfolio";
import { Review } from "@/components/review";
import { grade, layoutFacts, type LayoutFacts, type SpellCheck } from "@/lib/grade";
import { REGIONS, isRegion } from "@/lib/grade/region";
import { loadSpell } from "@/lib/grade/spell";
import { STAGES } from "@/lib/grade/stage";
import { pdfToResume } from "@/lib/parse/to-resume";
import type { DocType, Resume, Stage } from "@/lib/resume/types";
import { parseResumeJson } from "@/lib/resume/validate";
import { useLibrary } from "@/lib/store/use-library";
import { GradeView } from "./grade-view";

const Editor = dynamic(() => import("@/components/editor/editor"), { ssr: false, loading: () => <p className="text-muted">loading editor…</p> });

const SELECT = "border border-edge bg-field px-2 py-1";
const BUTTON = "border border-edge px-3 py-1 hover:border-fg disabled:opacity-40";
const STAGE_KEYS = Object.keys(STAGES) as Stage[];

export function App() {
  const lib = useLibrary();
  const [tab, setTab] = useState<"grade" | "edit" | "job" | "portfolio" | "review">("grade");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [loaded, setLoaded] = useState<{ variant: string; check: SpellCheck } | null>(null);

  const record = lib.current;
  const resume = record?.resume;
  const meta = resume?.meta?.offerready ?? {};
  const region = isRegion(meta.region) ? meta.region : "us";
  const docType: DocType = meta.docType === "cv" ? "cv" : "resume";
  const stage = meta.stage && STAGE_KEYS.includes(meta.stage) ? meta.stage : undefined;

  const variant = REGIONS[region].spelling;
  const spell = loaded?.variant === variant ? loaded.check : undefined;
  useEffect(() => {
    if (!resume) return;
    let live = true;
    loadSpell(variant)
      .then((check) => live && setLoaded({ variant, check }))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [resume, variant]);

  const job = meta.job;
  const result = useMemo(
    () => (resume ? grade(resume, { region, docType, stage, layout: record?.layout, spell, job }) : null),
    [resume, region, docType, stage, record?.layout, spell, job],
  );

  const setResume = (next: Resume) => lib.update({ resume: next });
  const setMeta = (patch: Record<string, unknown>) =>
    resume && setResume({ ...resume, meta: { ...resume.meta, offerready: { ...meta, ...patch } } });

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      let next: Resume;
      let layout: LayoutFacts | undefined;
      if (file.name.toLowerCase().endsWith(".json")) {
        const parsed = parseResumeJson(await file.text());
        if (!parsed.ok) {
          setError(parsed.error);
          return;
        }
        next = parsed.resume;
      } else {
        const { extractPdf } = await import("@/lib/pdf/extract");
        const doc = await extractPdf(await file.arrayBuffer());
        next = pdfToResume(doc);
        layout = layoutFacts(doc);
      }
      lib.create(next, next.basics.name || file.name.replace(/\.[^.]+$/, ""), layout, file.name);
      setTab("grade");
    } catch (e) {
      setError(`Could not read ${file.name}: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  }

  const dropzone = (
    <label
      className="block cursor-pointer border border-dashed border-edge p-10 text-center hover:border-fg"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        onFile(e.dataTransfer.files[0]);
      }}
    >
      <input type="file" accept=".pdf,.json,application/pdf,application/json" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
      {busy ? "reading…" : "drop a pdf or json resume, or click to choose"}
    </label>
  );

  const startBlank = () => {
    lib.create({ basics: {} }, "untitled");
    setTab("edit");
  };

  if (!record || !resume || !result) {
    return (
      <div className="mt-10 space-y-4">
        <Panel title="start">
          {dropzone}
          <button type="button" className={`${BUTTON} mt-3`} onClick={startBlank}>or start from scratch in the editor</button>
          {error && <p role="alert" className="mt-3 text-bad">{error}</p>}
        </Panel>
      </div>
    );
  }

  return (
    <div className="mt-8 space-y-6">
      <div className="sticky top-0 z-10 -mx-4 space-y-3 border-b border-line bg-bg px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Saved resumes" className={SELECT} value={record.id} onChange={(e) => lib.select(e.target.value)}>
            {lib.items.map((r) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>
          <input aria-label="Resume name" className={`${SELECT} min-w-0 flex-1`} value={record.name} onChange={(e) => lib.update({ name: e.target.value })} />
          <label className={`${BUTTON} cursor-pointer`}>
            <input type="file" accept=".pdf,.json,application/pdf,application/json" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
            {busy ? "reading…" : "upload"}
          </label>
          <button type="button" className={BUTTON} onClick={startBlank}>new</button>
          <button type="button" className={BUTTON} onClick={() => lib.create(structuredClone(record.resume), `${record.name} copy`, record.layout)}>duplicate</button>
          {confirmDelete ? (
            <button type="button" className={`${BUTTON} text-bad`} onClick={() => { lib.remove(record.id); setConfirmDelete(false); }} onBlur={() => setConfirmDelete(false)}>
              really delete?
            </button>
          ) : (
            <button type="button" className={BUTTON} onClick={() => setConfirmDelete(true)}>delete</button>
          )}
        </div>
        <div role="tablist" className="flex gap-1">
          {(["grade", "edit", "review", "job", "portfolio"] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              className={`border px-4 py-1.5 ${tab === t ? "border-fg bg-fg text-bg" : "border-line text-muted hover:border-fg hover:text-fg"}`}
              onClick={() => setTab(t)}
            >
              {t === "job" && job ? `job: ${job.title.slice(0, 24)}` : t}
            </button>
          ))}
        </div>
        {error && <p role="alert" className="text-bad">{error}</p>}
      </div>

      {tab === "grade" && (
        <>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2">
              region
              <select className={SELECT} value={region} onChange={(e) => setMeta({ region: e.target.value })}>
                {Object.entries(REGIONS).map(([key, r]) => (
                  <option key={key} value={key}>{r.label}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2">
              type
              <select className={SELECT} value={docType} onChange={(e) => setMeta({ docType: e.target.value })}>
                <option value="resume">resume</option>
                <option value="cv">cv</option>
              </select>
            </label>
            <label className="flex items-center gap-2">
              stage
              <select className={SELECT} value={stage ?? "auto"} onChange={(e) => setMeta({ stage: e.target.value === "auto" ? undefined : e.target.value })}>
                <option value="auto">auto ({STAGES[result.stage].toLowerCase()})</option>
                {STAGE_KEYS.map((key) => (
                  <option key={key} value={key}>{STAGES[key].toLowerCase()}</option>
                ))}
              </select>
            </label>
            {!spell && <span className="text-xs text-muted">loading spell check…</span>}
          </div>
          <GradeView resume={resume} result={result} onChange={setResume} />
        </>
      )}
      {tab === "edit" && <Editor resume={resume} onChange={setResume} />}
      {tab === "job" && (
        <Panel title="target job">
          <JobPicker value={job} onChange={(next) => setMeta({ job: next })} />
        </Panel>
      )}
      {tab === "review" && <Review key={record.id} resume={resume} result={result} onChange={setResume} />}
      {tab === "portfolio" && <Portfolio key={record.id} resume={resume} onChange={setResume} />}
      <p className="text-xs text-muted">Saved in this browser only.</p>
    </div>
  );
}
