/**
 * @file src/components/features/workspace/workspace.tsx
 * @desc The resume workspace on the home page: library, upload, and the tool tabs.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { Confirm, Loading, Panel, type TabItem, TabPanel, Tabs, useToast } from "@/components/ui";
import { WORKSPACE_TABS, type WorkspaceTab } from "@/const/workspace";
import { useDocumentFlag } from "@/hooks/use-document-flag";
import { useGrade } from "@/hooks/use-grade";
import { useT } from "@/i18n/client";
import { isRegion, REGIONS } from "@/lib/grade/region";
import { isStage } from "@/lib/grade/stage";
import { isLanguage } from "@/lib/lang";
import { letterKey } from "@/lib/letter/key";
import { parseIssues } from "@/lib/parse/issues";
import { readResumeFile } from "@/lib/resume/read-file";
import type { DocType, Resume } from "@/lib/resume/types";
import { contentKey } from "@/lib/store/original";
import { useLibrary } from "@/lib/store/use-library";
import { fileStem } from "@/lib/utils/text";
import { GradedAs } from "./graded-as";
import { Notices } from "./notices";
import { ShareDialog } from "./share-dialog";
import { Start } from "./start";
import { Toolbar } from "./toolbar";
import { useExportLayout } from "./use-export-layout";
import { useShareLink } from "./use-share-link";
import { useSpell } from "./use-spell";
import { setTab, useTab } from "./use-tab";

/** Placeholder while a tab's code loads. */
const loading = () => <TabLoading />;

/**
 * The loading line, translated. A component so the dynamic() loaders above can use a hook.
 */
const TabLoading = () => <Loading>{useT("workspace")("loading")}</Loading>;

// Each tab's code loads the first time the tab is opened.
/** Loaded on demand with the grader; an empty workspace shows only the start screen. */
const GradeView = dynamic(() =>
  import("@/components/features/grade/grade-view").then((m) => m.GradeView),
);

const Editor = dynamic(() => import("@/components/features/editor/editor"), {
  ssr: false,
  loading,
});
const JobPicker = dynamic(
  () => import("@/components/features/job/job-picker").then((m) => m.JobPicker),
  { ssr: false, loading },
);
const Portfolio = dynamic(
  () => import("@/components/features/portfolio/portfolio").then((m) => m.Portfolio),
  { ssr: false, loading },
);
const Compare = dynamic(
  () => import("@/components/features/compare/compare").then((m) => m.Compare),
  { ssr: false, loading },
);
const Letter = dynamic(() => import("@/components/features/letter/letter").then((m) => m.Letter), {
  ssr: false,
  loading,
});
const Review = dynamic(() => import("@/components/features/review/review").then((m) => m.Review), {
  ssr: false,
  loading,
});

/**
 * The home page app. With no resume it shows the start screen; with one it shows
 * the toolbar and the tool tabs. Resumes live in this browser only.
 */
export const Workspace = () => {
  const lib = useLibrary();
  const toast = useToast();
  const t = useT("workspace");
  const tc = useT("common");
  const tab = useTab();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [sharing, setSharing] = useState(false);

  const record = lib.current;
  const resume = record?.resume;
  const meta = resume?.meta?.dokimasia ?? {};
  const shareLink = useShareLink(resume, sharing);

  const region = isRegion(meta.region) ? meta.region : "us";
  const docType: DocType = meta.docType === "cv" ? "cv" : "resume";
  const stage = isStage(meta.stage) ? meta.stage : undefined;
  const language = isLanguage(meta.language) ? meta.language : undefined;
  const { spell, failed: spellFailed } = useSpell(REGIONS[region].spelling, Boolean(resume));

  // An upload with its PDF kept grades as that PDF until the content is edited; after that, as the export.
  const unedited = useMemo(
    () => !!(record?.original && resume && record.originalKey === contentKey(resume)),
    [record, resume],
  );
  const uploadLayout = record?.original && !unedited ? undefined : record?.layout;
  const exported = useExportLayout(resume, record?.id, Boolean(uploadLayout));
  const layout = uploadLayout ?? exported.layout;
  const fromExport = !uploadLayout;
  const exportFailed = fromExport && exported.failed;

  // Only uploaded PDFs are checked: a JSON file or an edit is what the person wrote.
  const issues = useMemo(
    () => (resume && uploadLayout ? parseIssues(resume) : []),
    [resume, uploadLayout],
  );

  const job = meta.job;
  const result = useGrade(resume, { region, docType, stage, language, layout, spell, job });

  // The server-rendered intro in page.tsx collapses to its heading while a resume is open.
  useDocumentFlag("data-has-resume", Boolean(resume));

  const setResume = (next: Resume) => lib.update({ resume: next });
  const setMeta = (patch: Record<string, unknown>) =>
    resume && setResume({ ...resume, meta: { ...resume.meta, dokimasia: { ...meta, ...patch } } });

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const read = await readResumeFile(file);
      if (!read.ok) {
        setError(tc.msg(read.error));
        return;
      }
      const name = read.resume.basics.name || fileStem(file.name);
      lib.create(read.resume, name, read.layout, file.name, read.original);
      setTab("grade");
      toast(t("toast.read", { file: file.name }));
    } catch (e) {
      setError(
        t("readError", { file: file.name, error: e instanceof Error ? e.message : String(e) }),
      );
    } finally {
      setBusy(false);
    }
  };

  const startBlank = () => {
    lib.create({ basics: {} }, t("untitled"));
    setTab("edit");
  };

  const notices = <Notices error={error} saveError={lib.saveError} issues={issues} />;

  // Before saved resumes load (and in the server HTML) the start screen shows inert, so most
  // visitors, who have none, see no layout shift when it becomes live.
  if (!lib.ready || !record || !resume) {
    const start = (
      <Start
        busy={busy}
        onFile={onFile}
        onBlank={startBlank}
        onSample={() =>
          import("@/data/sample-resume").then(({ SAMPLE_NAME, SAMPLE_RESUME }) => {
            lib.create(structuredClone(SAMPLE_RESUME), SAMPLE_NAME);
            setTab("grade");
            toast(t("toast.sample"));
          })
        }
        onPaste={(r) => {
          lib.create(r, r.basics.name || t("pasted"));
          setTab("grade");
        }}
        notices={notices}
      />
    );
    return lib.ready ? (
      start
    ) : (
      <div inert aria-busy="true">
        {start}
      </div>
    );
  }
  if (!result) return <Loading className="mt-g5">{t("grading")}</Loading>;

  const duplicate = () => {
    const name = t("copyName", { name: record.name });
    lib.create(structuredClone(record.resume), name, record.layout);
    toast(t("toast.duplicated", { name }));
  };
  const remove = () => {
    lib.remove(record.id);
    setConfirmDelete(false);
    toast(t("toast.deleted", { name: record.name }));
  };

  const tabs: TabItem<WorkspaceTab>[] = WORKSPACE_TABS.map((id) => ({
    id,
    label:
      id === "job" && job ? (
        <>
          {t("tabs.job")} <span aria-hidden="true">●</span>
          <span className="sr-only">{t("tabs.targetSet")}</span>
        </>
      ) : (
        t(`tabs.${id}`)
      ),
  }));

  return (
    <div>
      <Toolbar
        record={record}
        items={lib.items}
        busy={busy}
        sharing={sharing}
        confirmingDelete={confirmDelete}
        onSelect={lib.select}
        onRename={(name) => lib.update({ name })}
        onFile={onFile}
        onNew={startBlank}
        onDuplicate={duplicate}
        onShare={() => setSharing(true)}
        onDelete={() => setConfirmDelete(true)}
      />

      {confirmDelete && (
        <Confirm
          label={t("confirmDelete.label")}
          action={t("toolbar.delete")}
          onConfirm={remove}
          onCancel={() => setConfirmDelete(false)}
          className="mt-g3"
        >
          {t("confirmDelete.body", { name: record.name })}
        </Confirm>
      )}
      {sharing && <ShareDialog link={shareLink} onClose={() => setSharing(false)} />}
      {busy && <Loading className="mt-g3">{t("readingFile")}</Loading>}
      {notices}

      <div className="sticky top-0 z-10 -mx-g4 mt-g4 flex items-center justify-between gap-g4 border-line border-b bg-bg px-g4 sm:mx-0 sm:px-0">
        <Tabs
          idBase="main"
          label={t("tabs.label")}
          tabs={tabs}
          value={tab}
          onChange={setTab}
          className="-mb-px"
        />
        <p className="hidden shrink-0 text-muted text-xs md:block">{t("savedHere")}</p>
      </div>

      <div className="pt-g5">
        {tab === "grade" && (
          <TabPanel idBase="main" id="grade">
            <GradeView
              fromExport={fromExport}
              exportFailed={exportFailed}
              onEdit={() => setTab("edit")}
              resume={resume}
              result={result}
              docType={docType}
              original={unedited ? record.original : undefined}
              onChange={setResume}
              controls={
                <GradedAs
                  region={region}
                  docType={docType}
                  stage={stage}
                  detected={result.stage}
                  language={language}
                  detectedLanguage={result.language}
                  spell={spell ? "ready" : spellFailed ? "failed" : "loading"}
                  onChange={setMeta}
                />
              }
            />
          </TabPanel>
        )}
        {tab === "edit" && (
          <TabPanel idBase="main" id="edit">
            <Editor
              key={record.id}
              resume={resume}
              onChange={setResume}
              result={result}
              region={region}
              docType={docType}
              original={record.original}
              unedited={unedited}
            />
          </TabPanel>
        )}
        {tab === "job" && (
          <TabPanel idBase="main" id="job" className="max-w-3xl">
            <Panel title={t("targetJob")}>
              <JobPicker
                value={job}
                onChange={(next) => setMeta({ job: next })}
                resume={resume}
                opts={{ region, docType, stage, language, layout, spell }}
              />
            </Panel>
          </TabPanel>
        )}
        {tab === "letter" && (
          <TabPanel idBase="main" id="letter" className="max-w-5xl">
            <Letter
              key={record.id}
              resume={resume}
              job={job}
              letter={job ? meta.letters?.[letterKey(job)] : undefined}
              onChange={(next) =>
                job && setMeta({ letters: { ...meta.letters, [letterKey(job)]: next } })
              }
              spell={spell}
              onPickJob={() => setTab("job")}
            />
          </TabPanel>
        )}
        {tab === "review" && (
          <TabPanel idBase="main" id="review" className="max-w-3xl">
            <Review key={record.id} resume={resume} result={result} onChange={setResume} />
          </TabPanel>
        )}
        {tab === "portfolio" && (
          <TabPanel idBase="main" id="portfolio" className="max-w-3xl">
            <Portfolio key={record.id} resume={resume} onChange={setResume} />
          </TabPanel>
        )}
        {tab === "compare" && (
          <TabPanel idBase="main" id="compare" className="max-w-4xl">
            <Compare
              current={record}
              items={lib.items}
              result={result}
              opts={{ region, docType, stage, language, spell, job }}
            />
          </TabPanel>
        )}
      </div>
      <p className="mt-g5 text-muted text-xs md:hidden">{t("savedHereLine")}</p>
    </div>
  );
};
