"use client";

import { ResumePdf } from "@dokimasia/render";
import { pdf } from "@react-pdf/renderer";
import { useEffect, useRef, useState } from "react";
import { Panel } from "@/components/panel";
import { Alert, cx, Loading, Skeleton, Spinner } from "@/components/ui";
import type { Resume } from "@/lib/resume/types";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
// Wait for a pause in typing before laying the document out again.
const PAUSE = 400;

// Draws the exported PDF page by page onto canvases with pdf.js. An <iframe> would lean on the browser's
// PDF viewer, which phones do not have, and could not report the page count.
export function Preview({
  resume,
  onPages,
  className,
}: {
  /** Already tidied, as it will be exported. */ resume: Resume;
  onPages: (pages: number) => void;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState<{ resume: Resume; pages: number } | null>(null);
  const [error, setError] = useState("");
  const busy = done?.resume !== resume;

  useEffect(() => {
    let live = true;
    const timer = setTimeout(async () => {
      try {
        const blob = await pdf(<ResumePdf resume={resume} />).toBlob();
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = `${BASE_PATH}/pdf.worker.min.mjs`;
        const doc = await pdfjs.getDocument({
          data: new Uint8Array(await blob.arrayBuffer()),
          standardFontDataUrl: `${BASE_PATH}/standard_fonts/`,
        }).promise;
        const pages: HTMLCanvasElement[] = [];
        for (let n = 1; n <= doc.numPages && live; n++) {
          const page = await doc.getPage(n);
          const viewport = page.getViewport({ scale: 2 });
          const canvas = document.createElement("canvas");
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          canvas.className = "block h-auto w-full border border-line bg-white";
          canvas.setAttribute("role", "img");
          canvas.setAttribute("aria-label", `page ${n} of ${doc.numPages}`);
          await page.render({ canvas, viewport }).promise;
          pages.push(canvas);
        }
        const count = doc.numPages;
        void doc.loadingTask.destroy();
        if (!live) return;
        // Swapped in one go, so the old pages stay up until the new ones are drawn.
        box.current?.replaceChildren(...pages);
        setDone({ resume, pages: count });
        setError("");
        onPages(count);
      } catch (e) {
        if (live) setError(e instanceof Error ? e.message : String(e));
      }
    }, PAUSE);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [resume, onPages]);

  return (
    <Panel
      title="preview"
      className={className}
      aside={
        done &&
        (busy ? (
          <Spinner label="updating" />
        ) : (
          <span className="tabular-nums">
            {done.pages} {done.pages === 1 ? "page" : "pages"}
          </span>
        ))
      }
    >
      <Alert className="mb-g3">{error && `Could not draw the preview: ${error}`}</Alert>
      {!done && !error && (
        <div>
          <Loading className="mb-g3">rendering preview</Loading>
          <Skeleton className="aspect-[8.5/11] h-auto w-full" />
        </div>
      )}
      <div
        ref={box}
        aria-busy={busy}
        className={cx(
          "space-y-g3 lg:max-h-[calc(100dvh-8.5rem)] lg:overflow-y-auto",
          !done && "hidden",
        )}
      />
    </Panel>
  );
}
