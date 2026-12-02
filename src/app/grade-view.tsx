"use client";

import { useState } from "react";
import { Findings, Flags } from "@/components/findings";
import { Panel } from "@/components/panel";
import { HowWeGrade } from "@/components/rules";
import { Scores } from "@/components/scores";
import type { GradeResult } from "@/lib/grade";
import { download, slug } from "@/lib/render/download";
import type { Resume } from "@/lib/resume/types";
import { parseResumeJson } from "@/lib/resume/validate";

const BUTTON = "border border-line px-3 py-1 hover:border-fg disabled:opacity-40";

export function GradeView({ resume, result, onChange }: { resume: Resume; result: GradeResult; onChange: (r: Resume) => void }) {
  const [json, setJson] = useState(() => JSON.stringify(resume, null, 2));
  const [synced, setSynced] = useState(resume);
  const [error, setError] = useState("");

  // Keep the textarea in step when the resume changes elsewhere (editor, library).
  if (resume !== synced) {
    setSynced(resume);
    setJson(JSON.stringify(resume, null, 2));
  }

  function regrade() {
    const parsed = parseResumeJson(json);
    if (parsed.ok) {
      setError("");
      onChange(parsed.resume);
    } else setError(parsed.error);
  }

  return (
    <div className="space-y-8">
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
        <p className="text-muted">This is what the grader read. Fix anything the parser got wrong, then regrade, or use the edit tab.</p>
        <textarea
          aria-label="Parsed JSON Resume"
          className="mt-3 h-80 w-full border border-line bg-bg p-2 text-xs"
          spellCheck={false}
          value={json}
          onChange={(e) => setJson(e.target.value)}
        />
        {error && <p role="alert" className="mt-2 text-bad">{error}</p>}
        <div className="mt-2 flex gap-2">
          <button type="button" className={BUTTON} onClick={regrade}>regrade</button>
          <button type="button" className={BUTTON} onClick={() => download(new Blob([json], { type: "application/json" }), `${slug(resume.basics.name)}_resume.json`)}>
            download json
          </button>
        </div>
      </Panel>
    </div>
  );
}
