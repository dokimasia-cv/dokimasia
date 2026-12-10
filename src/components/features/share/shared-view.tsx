/**
 * @file src/components/features/share/shared-view.tsx
 * @desc The view for a resume shared by link.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Alert, Button, LINK, Loading, useToast } from "@/components/ui";
import { useGrade } from "@/hooks/use-grade";
import { useT } from "@/i18n/client";
import { Link } from "@/i18n/navigation";
import type { LayoutFacts, SpellCheck } from "@/lib/grade";
import { isField } from "@/lib/grade/field";
import { isRegion, REGIONS } from "@/lib/grade/region";
import { loadSpell } from "@/lib/grade/spell";
import type { DocType, Resume } from "@/lib/resume/types";
import { decodeShare } from "@/lib/share/link";
import { useLibrary } from "@/lib/store/use-library";

/** Loaded on demand with the grader, behind the "reading the link" state. */
const GradeView = dynamic(() =>
  import("@/components/features/grade/grade-view").then((m) => m.GradeView),
);

/**
 * Renders the grade of a resume that arrived in the link's fragment. Fixes change this tab only,
 * and nothing is saved unless the reader asks for a copy in their own library.
 */
export const SharedView = () => {
  const t = useT("view", "ui");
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
          import("@/lib/edit/tidy"),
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

  const result = useGrade(resume, {
    region,
    docType,
    stage: meta.stage,
    field: isField(meta.field) ? meta.field : undefined,
    layout: layout.facts,
    spell,
    job: meta.job,
  });

  if (error)
    return (
      <div className="mt-g5 max-w-prose space-y-g3">
        <Alert>{error}</Alert>
        <p>
          <Link className={LINK} href="/">
            {t("gradeYourOwnResume")}
          </Link>
        </p>
      </div>
    );
  if (!resume || !result) return <Loading className="mt-g5">{t("readingTheLink")}</Loading>;

  const keep = () => {
    lib.create(
      structuredClone(resume),
      t("copyName", { name: resume.basics.name || t("unnamed") }),
    );
    setSaved(true);
    toast(t("saved"));
  };

  return (
    <>
      <div
        role="note"
        className="mt-g4 mb-g5 flex flex-wrap items-center gap-x-g4 gap-y-g2 border border-line px-g3 py-g2 text-sm"
      >
        <p className="min-w-0 flex-1 basis-72 text-muted">{t("thisResumeCameInside")}</p>
        {saved ? (
          <Link className={LINK} href="/">
            {t("openMyLibrary")}
          </Link>
        ) : (
          <Button onClick={keep} disabled={!lib.ready}>
            {t("saveACopyTo")}
          </Button>
        )}
      </div>
      <GradeView
        resume={resume}
        result={result}
        onChange={setResume}
        exportFailed={layout.failed}
      />
    </>
  );
};
