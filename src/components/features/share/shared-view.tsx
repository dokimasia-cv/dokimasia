/**
 * @file src/components/features/share/shared-view.tsx
 * @desc The view for a resume shared by link.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { useEffect, useMemo, useState } from "react";
import { GradeView } from "@/components/features/grade/grade-view";
import { Alert, Button, LINK, Loading, useToast } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { grade, type LayoutFacts, type SpellCheck } from "@/lib/grade";
import { isRegion, REGIONS } from "@/lib/grade/region";
import { loadSpell } from "@/lib/grade/spell";
import type { DocType, Resume } from "@/lib/resume/types";
import { decodeShare } from "@/lib/share/link";
import { useLibrary } from "@/lib/store/use-library";

/**
 * Renders the grade of a resume that arrived in the link's fragment. Fixes change this tab only,
 * and nothing is saved unless the reader asks for a copy in their own library.
 */
export const SharedView = () => {
  const lib = useLibrary();
  const toast = useToast();
  const [resume, setResume] = useState<Resume | null>(null);
  const [error, setError] = useState("");
  const [spell, setSpell] = useState<SpellCheck>();
  const [layout, setLayout] = useState<{ facts?: LayoutFacts; failed?: boolean }>({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const read = () =>
      decodeShare(window.location.hash).then((d) => {
        if (d.ok) {
          setResume(d.resume);
          setError("");
        } else setError(d.error);
      });
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const meta = resume?.meta?.dokimasia ?? {};
  const region = isRegion(meta.region) ? meta.region : "us";
  const docType: DocType = meta.docType === "cv" ? "cv" : "resume";
  const variant = REGIONS[region].spelling;

  useEffect(() => {
    if (!resume) return;
    let live = true;
    loadSpell(variant)
      .then((c) => live && setSpell(() => c))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [resume, variant]);

  // The sender's PDF isn't in the link, so ATS is graded on Dokimasia's export, as in the app.
  useEffect(() => {
    if (!resume) return;
    let live = true;
    const timer = setTimeout(async () => {
      try {
        const [{ exportLayout }, { tidy }] = await Promise.all([
          import("@/lib/pdf/export-layout"),
          import("@/components/features/editor/form"),
        ]);
        const facts = await exportLayout(tidy(resume));
        if (live) setLayout({ facts });
      } catch {
        if (live) setLayout({ failed: true });
      }
    }, 300);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [resume]);

  const result = useMemo(
    () =>
      resume
        ? grade(resume, {
            region,
            docType,
            stage: meta.stage,
            layout: layout.facts,
            spell,
            job: meta.job,
          })
        : null,
    [resume, region, docType, meta.stage, meta.job, layout.facts, spell],
  );

  if (error)
    return (
      <div className="mt-g5 max-w-prose space-y-g3">
        <Alert>{error}</Alert>
        <p>
          <Link className={LINK} href="/">
            grade your own resume
          </Link>
        </p>
      </div>
    );
  if (!resume || !result) return <Loading className="mt-g5">reading the link</Loading>;

  const keep = () => {
    lib.create(structuredClone(resume), `${resume.basics.name || "shared"} (shared)`);
    setSaved(true);
    toast("saved a copy to this browser");
  };

  return (
    <>
      <div
        role="note"
        className="mt-g4 mb-g5 flex flex-wrap items-center gap-x-g4 gap-y-g2 border border-line px-g3 py-g2 text-sm"
      >
        <p className="min-w-0 flex-1 basis-72 text-muted">
          This resume came inside the link and was never uploaded. Fixes here change this tab only.
        </p>
        {saved ? (
          <Link className={LINK} href="/">
            open my library
          </Link>
        ) : (
          <Button onClick={keep} disabled={!lib.ready}>
            save a copy to edit it
          </Button>
        )}
      </div>
      <GradeView
        resume={resume}
        result={result}
        onChange={setResume}
        fromExport
        exportFailed={layout.failed}
      />
    </>
  );
};
