"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { PasteImport } from "@/components/editor/paste-import";
import { Panel } from "@/components/panel";
import {
  Alert,
  Button,
  cx,
  Field,
  FileButton,
  Input,
  LINK,
  Loading,
  MENU_ITEM,
  Menu,
  Select,
  Skeleton,
  type TabItem,
  TabPanel,
  Tabs,
  useToast,
} from "@/components/ui";
import { grade, type LayoutFacts, layoutFacts, type SpellCheck } from "@/lib/grade";
import { isRegion, REGIONS } from "@/lib/grade/region";
import { loadSpell } from "@/lib/grade/spell";
import { STAGES } from "@/lib/grade/stage";
import { letterKey } from "@/lib/letter/key";
import { parseIssues } from "@/lib/parse/issues";
import type { DocType, Resume, Stage } from "@/lib/resume/types";
import { parseResumeJson } from "@/lib/resume/validate";
import { SAMPLE_NAME, SAMPLE_RESUME } from "@/lib/sample";
import { MAX_JSON_BYTES } from "@/lib/store/guard";
import { contentKey } from "@/lib/store/original";
import { useLibrary } from "@/lib/store/use-library";
import { GradeView } from "./grade-view";

// Each tab's code loads the first time the tab is opened.
const loading = () => <Loading>loading</Loading>;
const Editor = dynamic(() => import("@/components/editor/editor"), { ssr: false, loading });
const JobPicker = dynamic(() => import("@/components/job-picker").then((m) => m.JobPicker), {
  ssr: false,
  loading,
});
const Portfolio = dynamic(() => import("@/components/portfolio").then((m) => m.Portfolio), {
  ssr: false,
  loading,
});
const Compare = dynamic(() => import("@/components/compare").then((m) => m.Compare), {
  ssr: false,
  loading,
});
const Letter = dynamic(() => import("@/components/letter").then((m) => m.Letter), {
  ssr: false,
  loading,
});
const Review = dynamic(() => import("@/components/review").then((m) => m.Review), {
  ssr: false,
  loading,
});

const STAGE_KEYS = Object.keys(STAGES) as Stage[];
const ACCEPT = ".pdf,.json,application/pdf,application/json";

// The open tab lives in the URL hash, so reload and back/forward keep it.
const TABS = ["grade", "edit", "review", "job", "letter", "portfolio", "compare"] as const;
type Tab = (typeof TABS)[number];
let lastTab: Tab = "grade";
function readTab(): Tab {
  const hash = window.location.hash.slice(1) as Tab;
  // Other hashes (the skip link) leave the tab alone.
  if (TABS.includes(hash)) lastTab = hash;
  return lastTab;
}
function subscribeHash(notify: () => void) {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
}
function setTab(tab: Tab) {
  lastTab = tab;
  if (window.location.hash.slice(1) !== tab) window.location.hash = tab;
}

const FEATURES: { name: string; text: string; href?: string }[] = [
  {
    name: "grade",
    text: "Five scores from a public rule list. Every point shows the line that earned or lost it.",
  },
  { name: "edit", text: "A form editor with a live PDF preview." },
  {
    name: "export",
    text: "PDF, Markdown or JSON Resume, or a public copy without your phone or street address.",
  },
  {
    name: "compare",
    text: "Two versions side by side: every changed line and how each score moved.",
  },
  {
    name: "job match",
    text: "Score your resume against a real listing, a description you paste or a JSON Resume job file, with the company's stack.",
  },
  {
    name: "cover letter",
    text: "A draft built only from your resume and the job, then checked: company named, skills backed up, no stock phrases.",
  },
  {
    name: "portfolio",
    text: "Checks your site, your GitHub and your LinkedIn profile, and whether LinkedIn matches your resume.",
  },
  { name: "oa practice", text: "Practice for online assessments.", href: "/oa/" },
  {
    name: "behavioral",
    text: 'Practice "tell me about a time" questions with stories from your resume.',
    href: "/behavioral/",
  },
];

export function App() {
  const lib = useLibrary();
  const toast = useToast();
  const tab = useSyncExternalStore<Tab>(subscribeHash, readTab, () => "grade");
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [shareLink, setShareLink] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<{ variant: string; check: SpellCheck } | null>(null);
  const [spellFailed, setSpellFailed] = useState(false);

  const record = lib.current;
  const resume = record?.resume;
  const meta = resume?.meta?.dokimasia ?? {};

  // The link is built when the dialog opens: Safari only lets a click write to the
  // clipboard if nothing was awaited first, and compressing is async.
  useEffect(() => {
    if (!sharing || !resume) return;
    let live = true;
    import("@/lib/share/link")
      .then(async ({ encodeShare, MAX_SHARE_CHARS }) => {
        const code = await encodeShare(resume);
        if (live)
          setShareLink(
            code.length > MAX_SHARE_CHARS ? "" : `${window.location.origin}/view/#${code}`,
          );
      })
      .catch(() => live && setShareLink(""));
    return () => {
      live = false;
    };
  }, [sharing, resume]);
  const region = isRegion(meta.region) ? meta.region : "us";
  const docType: DocType = meta.docType === "cv" ? "cv" : "resume";
  const stage = meta.stage && STAGE_KEYS.includes(meta.stage) ? meta.stage : undefined;

  const variant = REGIONS[region].spelling;
  const spell = loaded?.variant === variant ? loaded.check : undefined;
  useEffect(() => {
    if (!resume) return;
    let live = true;
    loadSpell(variant)
      .then((check) => {
        if (!live) return;
        setLoaded({ variant, check });
        setSpellFailed(false);
      })
      .catch(() => live && setSpellFailed(true));
    return () => {
      live = false;
    };
  }, [resume, variant]);

  // No uploaded PDF: grade the layout of the PDF the editor exports, refreshed after a pause in editing.
  // Keyed by record id, so switching resumes never grades one with another's export.
  const [exported, setExported] = useState<{
    id: string;
    layout?: LayoutFacts;
    failed?: boolean;
  } | null>(null);
  const recordId = record?.id;
  // An upload with its PDF kept grades as that PDF until the content is edited; after that, as the export.
  const unedited = useMemo(
    () => !!(record?.original && resume && record.originalKey === contentKey(resume)),
    [record, resume],
  );
  const uploadLayout = record?.original && !unedited ? undefined : record?.layout;
  useEffect(() => {
    if (!resume || !recordId || uploadLayout) return;
    let live = true;
    const timer = setTimeout(async () => {
      try {
        const [{ exportLayout }, { tidy }] = await Promise.all([
          import("@/lib/pdf/export-layout"),
          import("@/components/editor/form"),
        ]);
        const layout = await exportLayout(tidy(resume));
        if (live) setExported({ id: recordId, layout });
      } catch {
        // The ATS score stays n/a, and says why.
        if (live) setExported({ id: recordId, failed: true });
      }
    }, 600);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [resume, recordId, uploadLayout]);
  const mine = exported && exported.id === recordId ? exported : null;
  const layout = uploadLayout ?? mine?.layout;
  const fromExport = !uploadLayout;
  const exportFailed = fromExport && Boolean(mine?.failed);

  // Only uploaded PDFs are checked: a JSON file or an edit is what the person wrote.
  const issues = useMemo(
    () => (resume && uploadLayout ? parseIssues(resume) : []),
    [resume, uploadLayout],
  );

  const job = meta.job;
  const result = useMemo(
    () => (resume ? grade(resume, { region, docType, stage, layout, spell, job }) : null),
    [resume, region, docType, stage, layout, spell, job],
  );

  const setResume = (next: Resume) => lib.update({ resume: next });
  const setMeta = (patch: Record<string, unknown>) =>
    resume && setResume({ ...resume, meta: { ...resume.meta, dokimasia: { ...meta, ...patch } } });

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      let next: Resume;
      let layout: LayoutFacts | undefined;
      let original: Blob | undefined;
      if (file.name.toLowerCase().endsWith(".json")) {
        if (file.size > MAX_JSON_BYTES) {
          setError("That JSON file is too large to be a resume.");
          return;
        }
        const parsed = parseResumeJson(await file.text());
        if (!parsed.ok) {
          setError(parsed.error);
          return;
        }
        next = parsed.resume;
      } else {
        const [{ extractPdf, MAX_PDF_BYTES }, { pdfToResume }] = await Promise.all([
          import("@/lib/pdf/extract"),
          import("@/lib/parse/to-resume"),
        ]);
        if (file.size > MAX_PDF_BYTES) {
          setError(`That PDF is over ${MAX_PDF_BYTES / 1_000_000} MB.`);
          return;
        }
        const bytes = await file.arrayBuffer();
        // Copied before pdf.js reads (and may detach) the buffer.
        original = new Blob([bytes.slice(0)], { type: "application/pdf" });
        const doc = await extractPdf(bytes);
        next = pdfToResume(doc);
        layout = layoutFacts(doc);
      }
      lib.create(
        next,
        next.basics.name || file.name.replace(/\.[^.]+$/, ""),
        layout,
        file.name,
        original,
      );
      setTab("grade");
      toast(`read ${file.name}`);
    } catch (e) {
      setError(`Could not read ${file.name}: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  }

  const startBlank = () => {
    lib.create({ basics: {} }, "untitled");
    setTab("edit");
  };

  const loadSample = () => {
    lib.create(structuredClone(SAMPLE_RESUME), SAMPLE_NAME);
    setTab("grade");
    toast("sample resume loaded");
  };

  // The server-rendered intro in page.tsx collapses to its heading while a resume is open.
  const open = Boolean(resume);
  useEffect(() => {
    document.documentElement.toggleAttribute("data-has-resume", open);
    return () => document.documentElement.removeAttribute("data-has-resume");
  }, [open]);

  if (!lib.ready) {
    return (
      <div className="space-y-g4 py-g5" aria-busy="true">
        <Loading>loading saved resumes</Loading>
        <Skeleton className="h-10 max-w-xl" />
        <Skeleton className="h-40" />
      </div>
    );
  }

  if (!record || !resume || !result) {
    return (
      <div className="grid gap-x-g7 gap-y-g5 py-g4 sm:py-g6 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)]">
        <div className="order-last lg:order-none lg:col-start-1">
          <dl className="max-w-prose border-line border-t">
            {FEATURES.map((f) => (
              <div
                key={f.name}
                className="grid grid-cols-[11ch_minmax(0,1fr)] gap-x-g4 border-line border-b py-g3"
              >
                <dt>
                  {f.href ? (
                    <Link className={LINK} href={f.href}>
                      {f.name}
                    </Link>
                  ) : (
                    f.name
                  )}
                </dt>
                <dd className="text-muted">{f.text}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-g4 max-w-prose text-muted text-xs">
            One exception: the optional AI review sends resume text to a model, and says so before
            it sends anything. See{" "}
            <Link className={LINK} href="/privacy/">
              privacy
            </Link>
            .
          </p>
        </div>

        <Panel title="start" className="self-start lg:col-start-2 lg:row-start-1">
          <label
            className={cx(
              "flex min-h-44 cursor-pointer flex-col items-center justify-center gap-g1 border border-dashed p-g5 text-center transition-colors duration-100 focus-within:outline-2 focus-within:outline-accent focus-within:outline-offset-2",
              drag
                ? "border-fg border-solid bg-surface"
                : "border-edge hover:border-fg hover:bg-surface",
            )}
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              onFile(e.dataTransfer.files[0]);
            }}
          >
            <input
              type="file"
              accept={ACCEPT}
              className="sr-only"
              disabled={busy}
              onChange={(e) => onFile(e.target.files?.[0])}
            />
            {busy ? (
              <Loading>reading file</Loading>
            ) : drag ? (
              <span>release to grade it</span>
            ) : (
              <>
                <span aria-hidden="true" className="text-lg text-muted">
                  ↓
                </span>
                <span>drop your resume here</span>
                <span className="text-muted">or click to choose a file</span>
                <span className="mt-g2 text-muted text-xs">
                  .pdf, a LinkedIn profile PDF, or .json (JSON Resume)
                </span>
              </>
            )}
          </label>
          <Alert className="mt-g3">{error}</Alert>
          <Alert className="mt-g3">
            {lib.saveError && (
              <>
                Couldn&apos;t save to this browser, so recent changes may be lost when you close the
                tab. Download the JSON from the edit tab to keep them.
              </>
            )}
          </Alert>
          {issues.length > 0 && (
            <div role="status" className="mt-g3 border border-warn px-g3 py-g2">
              <p>
                This PDF may not have been read correctly, so the scores may be off. Check it on the
                edit tab.
              </p>
              <ul className="mt-g1 list-disc pl-g4 text-muted text-sm">
                {issues.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            </div>
          )}
          <p className="mt-g4 text-muted text-xs">no resume at hand?</p>
          <div className="mt-g2 flex flex-wrap gap-g2">
            <Button onClick={loadSample}>try a sample resume</Button>
            <Button onClick={startBlank}>start from scratch</Button>
          </div>
          <div className="mt-g4">
            <PasteImport
              onImport={(r) => {
                lib.create(r, r.basics.name || "pasted");
                setTab("grade");
              }}
            />
          </div>
        </Panel>
      </div>
    );
  }

  const duplicate = () => {
    lib.create(structuredClone(record.resume), `${record.name} copy`, record.layout);
    toast(`duplicated as "${record.name} copy"`);
  };
  const openShare = () => {
    setShareLink(null);
    setSharing(true);
  };
  const copyShare = () => {
    if (!shareLink) return;
    navigator.clipboard.writeText(shareLink).then(
      () => {
        setSharing(false);
        toast("link copied");
      },
      () => {
        const field = document.getElementById("share-link") as HTMLInputElement | null;
        field?.select();
        toast("couldn't copy: the link is selected, copy it by hand");
      },
    );
  };
  const remove = () => {
    lib.remove(record.id);
    setConfirmDelete(false);
    toast(`deleted "${record.name}"`);
  };

  const tabs: TabItem<Tab>[] = TABS.map((t) => ({
    id: t,
    label:
      t === "job" && job ? (
        <>
          job <span aria-hidden="true">●</span>
          <span className="sr-only"> (target set)</span>
        </>
      ) : (
        t
      ),
  }));

  return (
    <div>
      <div className="flex flex-wrap items-end gap-x-g3 gap-y-g2">
        <Field label="resume" className="w-full sm:w-60">
          <Select value={record.id} onChange={(e) => lib.select(e.target.value)}>
            {lib.items.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="name" className="flex-1 basis-40">
          <Input value={record.name} onChange={(e) => lib.update({ name: e.target.value })} />
        </Field>
        <div className="hidden gap-g2 md:flex">
          <FileButton accept={ACCEPT} onFile={onFile} busy={busy}>
            upload
          </FileButton>
          <Button onClick={startBlank}>new</Button>
          <Button onClick={duplicate}>duplicate</Button>
          <Button onClick={openShare} aria-expanded={sharing}>
            share
          </Button>
          <Button onClick={() => setConfirmDelete(true)} aria-expanded={confirmDelete}>
            delete
          </Button>
        </div>
        <Menu
          label={
            <>
              actions <span aria-hidden="true">▾</span>
            </>
          }
          className="md:hidden"
        >
          <label className={cx(MENU_ITEM, "focus-within:bg-surface")} data-menu-item>
            <input
              type="file"
              accept={ACCEPT}
              className="sr-only"
              onChange={(e) => {
                onFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            upload
          </label>
          <button type="button" className={MENU_ITEM} data-menu-item onClick={startBlank}>
            new
          </button>
          <button type="button" className={MENU_ITEM} data-menu-item onClick={duplicate}>
            duplicate
          </button>
          <button type="button" className={MENU_ITEM} data-menu-item onClick={openShare}>
            share
          </button>
          <button
            type="button"
            className={cx(MENU_ITEM, "text-bad")}
            data-menu-item
            onClick={() => setConfirmDelete(true)}
          >
            delete
          </button>
        </Menu>
      </div>

      {confirmDelete && (
        <div
          role="alertdialog"
          aria-label="Confirm delete"
          className="mt-g3 flex animate-enter flex-wrap items-center gap-x-g4 gap-y-g2 border border-bad px-g3 py-g2"
        >
          <p className="min-w-0 flex-1 basis-56 break-words">
            Delete &quot;{record.name}&quot; from this browser? This cannot be undone.
          </p>
          <div className="flex gap-g2">
            <Button variant="danger" autoFocus onClick={remove}>
              delete
            </Button>
            <Button onClick={() => setConfirmDelete(false)}>cancel</Button>
          </div>
        </div>
      )}
      {sharing && (
        <div
          role="dialog"
          aria-label="Share a link"
          className="mt-g3 flex animate-enter flex-wrap items-center gap-x-g4 gap-y-g2 border border-line px-g3 py-g2"
        >
          <p className="min-w-0 flex-1 basis-56 break-words text-sm">
            The link holds the whole resume, compressed after the <code>#</code>. That part of a
            link never reaches a server, so nothing is uploaded or stored. Anyone you give the link
            to can read the resume, the same as sending them the PDF.
          </p>
          {shareLink === "" && (
            <p className="basis-full text-sm">
              This resume is too long to share as a link. Send the JSON instead.
            </p>
          )}
          {shareLink && (
            <input
              id="share-link"
              readOnly
              value={shareLink}
              onFocus={(e) => e.currentTarget.select()}
              aria-label="Share link"
              className="min-w-0 basis-full border border-line bg-transparent px-g2 py-g1 font-mono text-xs"
            />
          )}
          <div className="flex gap-g2">
            <Button autoFocus onClick={copyShare} disabled={!shareLink}>
              copy link
            </Button>
            <Button onClick={() => setSharing(false)}>cancel</Button>
          </div>
        </div>
      )}
      {busy && <Loading className="mt-g3">reading file</Loading>}
      <Alert className="mt-g3">{error}</Alert>
      <Alert className="mt-g3">
        {lib.saveError && (
          <>
            Couldn&apos;t save to this browser, so recent changes may be lost when you close the
            tab. Download the JSON from the edit tab to keep them.
          </>
        )}
      </Alert>
      {issues.length > 0 && (
        <div role="status" className="mt-g3 border border-warn px-g3 py-g2">
          <p>
            This PDF may not have been read correctly, so the scores may be off. Check it on the
            edit tab.
          </p>
          <ul className="mt-g1 list-disc pl-g4 text-muted text-sm">
            {issues.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="sticky top-0 z-10 -mx-g4 mt-g4 flex items-center justify-between gap-g4 border-line border-b bg-bg px-g4 sm:mx-0 sm:px-0">
        <Tabs
          idBase="main"
          label="Resume tools"
          tabs={tabs}
          value={tab}
          onChange={setTab}
          className="-mb-px"
        />
        <p className="hidden shrink-0 text-muted text-xs md:block">saved in this browser only</p>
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
                <Panel title="graded as">
                  <div className="grid gap-g3 sm:grid-cols-3 lg:grid-cols-1">
                    <Field label="region">
                      <Select value={region} onChange={(e) => setMeta({ region: e.target.value })}>
                        {Object.entries(REGIONS).map(([key, r]) => (
                          <option key={key} value={key}>
                            {r.label}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="document type">
                      <Select
                        value={docType}
                        onChange={(e) => setMeta({ docType: e.target.value })}
                      >
                        <option value="resume">resume</option>
                        <option value="cv">cv</option>
                      </Select>
                    </Field>
                    <Field label="career stage">
                      <Select
                        value={stage ?? "auto"}
                        onChange={(e) =>
                          setMeta({ stage: e.target.value === "auto" ? undefined : e.target.value })
                        }
                      >
                        <option value="auto">auto ({STAGES[result.stage].toLowerCase()})</option>
                        {STAGE_KEYS.map((key) => (
                          <option key={key} value={key}>
                            {STAGES[key].toLowerCase()}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  </div>
                  {!spell &&
                    (spellFailed ? (
                      <p className="mt-g3 text-muted text-xs">
                        Spell check didn&apos;t load, so spelling isn&apos;t graded.
                      </p>
                    ) : (
                      <Loading className="mt-g3 text-xs">loading spell check</Loading>
                    ))}
                </Panel>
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
            <Panel title="target job">
              <JobPicker
                value={job}
                onChange={(next) => setMeta({ job: next })}
                resume={resume}
                opts={{ region, docType, stage, layout, spell }}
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
              opts={{ region, docType, stage, spell, job }}
            />
          </TabPanel>
        )}
      </div>
      <p className="mt-g5 text-muted text-xs md:hidden">Saved in this browser only.</p>
    </div>
  );
}
