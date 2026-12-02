"use client";

import { pdf } from "@react-pdf/renderer";
import { useEffect, useState } from "react";
import { download, slug } from "@/lib/render/download";
import { toMarkdown } from "@/lib/render/markdown";
import { ClassicPdf } from "@/lib/render/pdf-classic";
import type { Resume } from "@/lib/resume/types";
import { ResumeForm, tidy } from "./form";

const BUTTON = "border border-line px-3 py-1 hover:border-fg disabled:opacity-40";

// Loaded only on the edit tab, so react-pdf stays out of the grader bundle.
export default function Editor({ resume, onChange }: { resume: Resume; onChange: (r: Resume) => void }) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    let made: string | null = null;
    const t = setTimeout(async () => {
      try {
        const blob = await pdf(<ClassicPdf resume={tidy(resume)} />).toBlob();
        if (!live) return;
        made = URL.createObjectURL(blob);
        setUrl(made);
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

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div>
        <div className="mb-4 flex flex-wrap gap-2">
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
        <ResumeForm resume={resume} onChange={onChange} />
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
  );
}
