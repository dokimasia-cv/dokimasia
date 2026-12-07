/**
 * @file src/components/features/letter/letter.tsx
 * @desc The cover letter tab: a draft built around the chosen job and resume, with checks beside
 *       it.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { LetterPdf } from "@dokimasia/render";
import { pdf } from "@react-pdf/renderer";
import { useState } from "react";
import { FindingList } from "@/components/features/grade/findings";
import { rate } from "@/components/features/grade/rate";
import { SkillChip } from "@/components/features/job/job-fit";
import {
  Alert,
  Button,
  Confirm,
  Field,
  HINT,
  Input,
  Panel,
  Textarea,
  toneClass,
  useToast,
} from "@/components/ui";
import { useT } from "@/i18n/client";
import { buildContext } from "@/lib/grade/context";
import { covers } from "@/lib/grade/skills";
import { wordCount } from "@/lib/grade/text";
import type { SpellCheck } from "@/lib/grade/types";
import { skillCredit } from "@/lib/jobs/match";
import type { JobTarget } from "@/lib/jobs/types";
import { draftLetter, greeting } from "@/lib/letter/draft";
import { gradeLetter } from "@/lib/letter/grade";
import { download, slug } from "@/lib/render/download";
import type { Resume } from "@/lib/resume/types";
import { cx } from "@/lib/utils/cx";

export type LetterDraft = { text: string; manager?: string };

/**
 * Format today's date for the letter's heading.
 * @returns the date as text, such as "December 6, 2026"
 */
// The letter itself is drafted in English, so its date is too.
const today = () =>
  new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

/**
 * Renders the cover letter tab: a prompt to pick a job first, then the hiring manager field, draft
 * and redraft buttons, the letter text with a copy button, and the checks beside it.
 * @param props - the resume, job, letter draft, change handler, spell checker and the job picker
 *   handler
 */
export const Letter = ({
  resume,
  job,
  letter,
  onChange,
  spell,
  onPickJob,
}: {
  resume: Resume;
  job?: JobTarget;
  letter?: LetterDraft;
  onChange: (next: LetterDraft) => void;
  spell?: SpellCheck;
  onPickJob: () => void;
}) => {
  const t = useT("letter", "ui");
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!job)
    return (
      <Panel title={t("coverLetter")} className="max-w-3xl">
        <p className="max-w-prose">{t("aCoverLetterIs")}</p>
        <Button className="mt-g4" variant="primary" onClick={onPickJob}>
          {t("pickAJob")}
        </Button>
      </Panel>
    );

  const text = letter?.text ?? "";
  const manager = letter?.manager ?? "";
  const set = (patch: Partial<LetterDraft>) => onChange({ text, manager, ...patch });
  const draft = () => {
    set({ text: draftLetter(resume, job, manager) });
    setConfirm(false);
  };
  // A new name swaps the greeting line when it is still the one we wrote.
  const setManager = (next: string) => {
    const first = text.split("\n")[0];
    const fresh =
      first === greeting(job, manager)
        ? [greeting(job, next), ...text.split("\n").slice(1)].join("\n")
        : text;
    onChange({ text: fresh, manager: next });
  };

  const score = gradeLetter(text, resume, job, spell);
  const { tone, word } = rate("letter", score.score);
  const ctx = buildContext(resume, { region: "us", docType: "resume" });
  const shown = job.req.required.filter((s) => skillCredit(ctx, s).credit > 0);
  const words = wordCount(text);
  const file = `${slug(resume.basics.name)}_cover_letter_${slug(job.company)}`;

  const savePdf = async () => {
    setBusy(true);
    setError("");
    try {
      download(
        await pdf(<LetterPdf resume={resume} body={text} date={today()} />).toBlob(),
        `${file}.pdf`,
      );
      toast(t("saved", { file: `${file}.pdf` }));
    } catch (e) {
      setError(t("pdfFailed", { error: e instanceof Error ? e.message : String(e) }));
    } finally {
      setBusy(false);
    }
  };
  const copy = () =>
    void navigator.clipboard.writeText(text).then(
      () => toast("copied"),
      () => download(new Blob([text], { type: "text/plain" }), `${file}.txt`),
    );

  return (
    <div className="grid gap-g5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <Panel title={t("coverLetter")}>
        <p className="mb-g4 text-muted text-sm">
          {t("for")} <span className="text-fg">{job.title}</span>
          {job.company && (
            <>
              {" "}
              {t("at")} <span className="text-fg">{job.company}</span>
            </>
          )}
        </p>
        <div className="flex flex-wrap items-end gap-x-g3 gap-y-g2">
          <Field label={t("hiringManagerOptional")} className="flex-1 basis-48">
            <Input
              value={manager}
              placeholder={t("janeDoe")}
              onChange={(e) => setManager(e.target.value)}
            />
          </Field>
          {text.trim() && !confirm ? (
            <Button onClick={() => setConfirm(true)}>{t("redraft")}</Button>
          ) : !text.trim() ? (
            <Button variant="primary" onClick={draft}>
              {t("draftFromResume")}
            </Button>
          ) : null}
        </div>
        {confirm && (
          <Confirm
            label={t("confirmRedraft")}
            action={t("replace")}
            tone="warn"
            onConfirm={draft}
            onCancel={() => setConfirm(false)}
            className="mt-g3"
          >
            {t("replaceWhatYouWrote")}
          </Confirm>
        )}
        <Textarea
          aria-label={t("coverLetter2")}
          className="mt-g4 min-h-[28rem] font-sans leading-relaxed"
          value={text}
          placeholder={t("startFromADraft")}
          onChange={(e) => set({ text: e.target.value })}
        />
        <div className="mt-g3 flex flex-wrap items-center gap-g2">
          <Button
            variant="primary"
            busy={busy}
            disabled={!text.trim()}
            onClick={() => void savePdf()}
          >
            {t("downloadPdf")}
          </Button>
          <Button disabled={!text.trim()} onClick={copy}>
            {t("copyText")}
          </Button>
          <span className="ml-auto text-muted text-xs tabular-nums">
            {t("wordsWords", { words: words })}
          </span>
        </div>
        <p className={cx(HINT, "mt-g3")}>{t("theDraftOnlyUses")}</p>
        <Alert className="mt-g3">{error}</Alert>
      </Panel>

      <Panel title={t("checks")} className="lg:sticky lg:top-g7">
        {text.trim() ? (
          <p className="flex items-baseline gap-g2">
            <span className={cx("font-semibold text-2xl tabular-nums", toneClass(tone))}>
              {score.score}
            </span>
            <span className="text-muted text-xs">{word}</span>
          </p>
        ) : (
          <p className="text-muted">{t("nothingToCheckYet")}</p>
        )}
        {shown.length > 0 && (
          <div className="mt-g4">
            <p className="text-muted text-xs">{t("skillsTheyAskFor")}</p>
            <div className="mt-g2 flex flex-wrap gap-g1">
              {shown.map((s) => {
                const c = covers(text, s);
                return (
                  <SkillChip
                    key={s}
                    name={s}
                    state={c.hit ? (c.via ? "partly" : "have") : "missing"}
                    via={c.via}
                  />
                );
              })}
            </div>
          </div>
        )}
        {text.trim() && <FindingList findings={score.findings} className="mt-g4 text-sm" />}
      </Panel>
    </div>
  );
};
