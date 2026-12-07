/**
 * @file src/components/features/editor/preview.tsx
 * @desc The PDF preview, drawn page by page onto canvases with pdf.js.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { ResumePdf } from "@dokimasia/render";
import { pdf } from "@react-pdf/renderer";
import { useEffect, useRef, useState } from "react";
import { Alert, Loading, Panel, Skeleton, Spinner } from "@/components/ui";
import { BASE_PATH } from "@/const/site";
import { useT } from "@/i18n/client";
import { dateWordsFor, resumeLanguage } from "@/lib/lang";
import type { Resume } from "@/lib/resume/types";
import { cx } from "@/lib/utils/cx";

// Wait for a pause in typing before laying the document out again.
const PAUSE = 400;

/**
 * Renders the exported PDF onto canvases. An iframe would lean on the browser's PDF viewer, which
 * phones do not have, and could not report the page count. Layout waits for a pause in typing.
 * @param props - the tidied resume, the page count handler and a class name
 */
export const Preview = ({
  resume,
  onPages,
  className,
}: {
  /** Already tidied, as it will be exported. */ resume: Resume;
  onPages: (pages: number) => void;
  className?: string;
}) => {
  const box = useRef<HTMLDivElement>(null);
  const t = useT("editor", "preview");
  // Read through a ref so a new translator does not redraw the preview.
  const label = useRef(t);
  label.current = t;
  const [done, setDone] = useState<{ resume: Resume; pages: number } | null>(null);
  const [error, setError] = useState("");
  const busy = done?.resume !== resume;

  useEffect(() => {
    let live = true;
    const timer = setTimeout(async () => {
      try {
        const blob = await pdf(
          <ResumePdf resume={resume} dates={dateWordsFor(resumeLanguage(resume))} />,
        ).toBlob();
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
          canvas.setAttribute("aria-label", label.current("page", { n, total: doc.numPages }));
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

  const te = useT("editor");
  return (
    <Panel
      title={t("title")}
      className={className}
      aside={
        done &&
        (busy ? (
          <Spinner label={t("updating")} />
        ) : (
          <span className="tabular-nums">{te("editor.pages", { n: done.pages })}</span>
        ))
      }
    >
      <Alert className="mb-g3">{error && t("error", { error })}</Alert>
      {!done && !error && (
        <div>
          <Loading className="mb-g3">{t("rendering")}</Loading>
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
};
