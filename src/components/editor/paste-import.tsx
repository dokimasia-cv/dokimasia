"use client";

import { useId, useState } from "react";
import { textToResume } from "@/lib/parse/text";
import type { Resume } from "@/lib/resume/types";

const BUTTON = "border border-line px-3 py-1 hover:border-fg focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-40";

// Paste the plain text of a resume and get a JSON Resume back, read by the same parser as PDFs.
export function PasteImport({ onImport, open = false }: { onImport: (resume: Resume) => void; open?: boolean }) {
  const id = useId();
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  function run() {
    const resume = textToResume(text);
    const found = (resume.work?.length ?? 0) + (resume.education?.length ?? 0) + (resume.projects?.length ?? 0) + (resume.skills?.length ?? 0);
    if (!resume.basics.name && !found) {
      setError("Nothing could be read from that text. Keep the section headings (Experience, Education, Skills) on their own lines.");
      return;
    }
    setError("");
    setText("");
    onImport(resume);
  }

  return (
    <details open={open} className="border border-line p-3">
      <summary className="cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">paste resume text</summary>
      <label htmlFor={id} className="mt-2 block text-xs text-muted">
        Paste the text of a resume. Headings on their own lines, one bullet per line, dates at the end of the title line. Check the result afterwards: plain text has no layout to go on.
      </label>
      <textarea id={id} data-native-undo className="mt-1 h-40 w-full border border-edge bg-field p-2 text-xs outline-none focus:border-accent" spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} />
      {error && <p role="alert" className="mt-1 text-xs text-bad">{error}</p>}
      <button type="button" className={`${BUTTON} mt-2`} disabled={!text.trim()} onClick={run}>import text</button>
    </details>
  );
}
