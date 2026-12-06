/**
 * @file src/components/features/editor/paste-import.tsx
 * @desc Import a resume by pasting its plain text, read by the same parser as uploaded PDFs.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { useId, useState } from "react";
import { Alert, Button, HINT, Textarea } from "@/components/ui";
import { textToResume } from "@/lib/parse/text";
import type { Resume } from "@/lib/resume/types";
import { cx } from "@/lib/utils/cx";

/**
 * Renders a disclosure with a text box that turns pasted resume text into a JSON Resume.
 * @param props - the import handler and whether the disclosure starts open
 */
export const PasteImport = ({
  onImport,
  open = false,
}: {
  onImport: (resume: Resume) => void;
  open?: boolean;
}) => {
  const id = useId();
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  const run = () => {
    const resume = textToResume(text);
    const found =
      (resume.work?.length ?? 0) +
      (resume.education?.length ?? 0) +
      (resume.projects?.length ?? 0) +
      (resume.skills?.length ?? 0);
    // A name needs letters: a line of punctuation is not a resume.
    if (!/\p{L}{2}/u.test(resume.basics.name ?? "") && !found) {
      setError(
        "Nothing could be read from that text. Keep the section headings (Experience, Education, Skills) on their own lines.",
      );
      return;
    }
    setError("");
    setText("");
    onImport(resume);
  };

  return (
    <details open={open}>
      <summary className="disclosure flex min-h-10 items-center sm:min-h-8">
        paste resume text
      </summary>
      <div className="mt-g2 flex flex-col gap-g2">
        <label htmlFor={id} className={cx(HINT)}>
          Headings on their own lines, one bullet per line, dates at the end of the title line.
          Check the result afterwards: plain text has no layout to go on.
        </label>
        {/* Keeps its own text, so the browser's undo applies here, not the editor's. */}
        <Textarea
          id={id}
          data-native-undo
          className="h-40 text-xs! leading-normal!"
          spellCheck={false}
          placeholder={
            "Jane Doe\njane@example.com\n\nExperience\nSoftware Engineer, Acme  2022-03 to present\n- Cut build time from 12 minutes to 4"
          }
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <Alert>{error}</Alert>
        <div>
          <Button disabled={!text.trim()} onClick={run}>
            import text
          </Button>
        </div>
      </div>
    </details>
  );
};
