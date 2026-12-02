"use client";

import { useEffect, useMemo, useState } from "react";
import { Findings, Flags } from "@/components/findings";
import { Panel } from "@/components/panel";
import { HowWeGrade } from "@/components/rules";
import { Scores } from "@/components/scores";
import { grade, layoutFacts, type LayoutFacts, type SpellCheck } from "@/lib/grade";
import { REGIONS, isRegion } from "@/lib/grade/region";
import { loadSpell } from "@/lib/grade/spell";
import { STAGES } from "@/lib/grade/stage";
import { pdfToResume } from "@/lib/parse/to-resume";
import type { DocType, Region, Resume, Stage } from "@/lib/resume/types";
import { parseResumeJson } from "@/lib/resume/validate";

const SELECT = "border border-line bg-bg px-2 py-1";
const BUTTON = "border border-line px-3 py-1 hover:border-fg disabled:opacity-40";

export function Grader() {
  const [resume, setResume] = useState<Resume | null>(null);
  const [layout, setLayout] = useState<LayoutFacts | undefined>();
  const [fileName, setFileName] = useState("");
  const [json, setJson] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [region, setRegion] = useState<Region>("us");
  const [docType, setDocType] = useState<DocType>("resume");
  const [stage, setStage] = useState<Stage | "auto">("auto");
  const [loaded, setLoaded] = useState<{ variant: string; check: SpellCheck } | null>(null);

  // The dictionary loads after the first grade; the grade reruns when it arrives.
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

  const result = useMemo(
    () => (resume ? grade(resume, { region, docType, layout, spell, stage: stage === "auto" ? undefined : stage }) : null),
    [resume, region, docType, layout, spell, stage],
  );

  function load(next: Resume, facts?: LayoutFacts) {
    const meta = next.meta?.offerready;
    if (isRegion(meta?.region)) setRegion(meta.region);
    if (meta?.docType === "resume" || meta?.docType === "cv") setDocType(meta.docType);
    setResume(next);
    setLayout(facts);
    setJson(JSON.stringify(next, null, 2));
    setError("");
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    setFileName(file.name);
    setBusy(true);
    setError("");
    try {
      if (file.name.toLowerCase().endsWith(".json")) {
        const parsed = parseResumeJson(await file.text());
        if (parsed.ok) load(parsed.resume);
        else setError(parsed.error);
      } else {
        const { extractPdf } = await import("@/lib/pdf/extract");
        const doc = await extractPdf(await file.arrayBuffer());
        load(pdfToResume(doc), layoutFacts(doc));
      }
    } catch (e) {
      setError(`Could not read ${file.name}: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  }

  function regrade() {
    const parsed = parseResumeJson(json);
    if (parsed.ok) {
      setResume(parsed.resume);
      setError("");
    } else setError(parsed.error);
  }

  function download() {
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileName.replace(/\.[^.]+$/, "") || "resume"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mt-10 space-y-8">
      <Panel title="upload">
        <label
          className="block cursor-pointer border border-dashed border-line p-6 text-center hover:border-fg"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            onFile(e.dataTransfer.files[0]);
          }}
        >
          <input type="file" accept=".pdf,.json,application/pdf,application/json" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
          {busy ? "reading…" : fileName ? `${fileName} · drop another` : "drop a pdf or json resume, or click to choose"}
        </label>
        <div className="mt-4 flex flex-wrap gap-4">
          <label className="flex items-center gap-2">
            region
            <select className={SELECT} value={region} onChange={(e) => setRegion(e.target.value as Region)}>
              {Object.entries(REGIONS).map(([key, r]) => (
                <option key={key} value={key}>{r.label}</option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            type
            <select className={SELECT} value={docType} onChange={(e) => setDocType(e.target.value as DocType)}>
              <option value="resume">resume</option>
              <option value="cv">cv</option>
            </select>
          </label>
          <label className="flex items-center gap-2">
            stage
            <select className={SELECT} value={stage} onChange={(e) => setStage(e.target.value as Stage | "auto")}>
              <option value="auto">auto{result ? ` (${STAGES[result.stage].toLowerCase()})` : ""}</option>
              {Object.entries(STAGES).map(([key, label]) => (
                <option key={key} value={key}>{label.toLowerCase()}</option>
              ))}
            </select>
          </label>
        </div>
        {error && <p role="alert" className="mt-3 text-bad">{error}</p>}
        {resume && !spell && <p className="mt-3 text-xs text-muted">loading spell check…</p>}
      </Panel>

      {result && (
        <>
          <Panel title="scores">
            <Scores result={result} />
          </Panel>
          <Panel title="findings">
            <Findings result={result} />
          </Panel>
          <Panel title="flags">
            <Flags flags={result.flags} />
          </Panel>
          <Panel title="rules">
            <HowWeGrade />
          </Panel>
          <Panel title="parsed json resume">
            <p className="text-muted">This is what the grader read. Fix anything the parser got wrong, then regrade.</p>
            <textarea
              aria-label="Parsed JSON Resume"
              className="mt-3 h-80 w-full border border-line bg-bg p-2 text-xs"
              spellCheck={false}
              value={json}
              onChange={(e) => setJson(e.target.value)}
            />
            <div className="mt-2 flex gap-2">
              <button type="button" className={BUTTON} onClick={regrade}>regrade</button>
              <button type="button" className={BUTTON} onClick={download}>download json</button>
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}
