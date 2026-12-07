/**
 * @file src/lib/resume/read-file.ts
 * @desc Reads an uploaded resume file (PDF, LinkedIn PDF or JSON Resume) into a resume.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { type Msg, msg } from "@/i18n/msg";
import { type LayoutFacts, layoutFacts } from "@/lib/grade";
import { MAX_JSON_BYTES } from "@/lib/store/guard";
import type { Resume } from "./types";
import { parseResumeJson } from "./validate";

/** A file read into a resume, with the PDF's layout and bytes when it was a PDF. */
export type ReadFile =
  | { ok: true; resume: Resume; layout?: LayoutFacts; original?: Blob }
  | { ok: false; error: Msg };

/**
 * Read a JSON Resume file. Too-large and invalid files come back as errors.
 * @param file - the uploaded .json file
 */
const readJson = async (file: File): Promise<ReadFile> => {
  if (file.size > MAX_JSON_BYTES) return { ok: false, error: msg("common.read.jsonTooLarge") };
  const parsed = parseResumeJson(await file.text());
  return parsed.ok ? { ok: true, resume: parsed.resume } : { ok: false, error: parsed.error };
};

/**
 * Read a PDF in the browser: text into a resume, plus layout facts and a copy
 * of the bytes so the original can be shown and graded until it is edited.
 * pdf.js and the parser load on first use.
 * @param file - the uploaded PDF
 */
const readPdf = async (file: File): Promise<ReadFile> => {
  const [{ extractPdf, MAX_PDF_BYTES }, { pdfToResume }] = await Promise.all([
    import("@/lib/pdf/extract"),
    import("@/lib/parse/to-resume"),
  ]);
  if (file.size > MAX_PDF_BYTES)
    return { ok: false, error: msg("common.read.pdfTooLarge", { mb: MAX_PDF_BYTES / 1_000_000 }) };
  const bytes = await file.arrayBuffer();
  // Copied before pdf.js reads (and may detach) the buffer.
  const original = new Blob([bytes.slice(0)], { type: "application/pdf" });
  const doc = await extractPdf(bytes);
  return { ok: true, resume: pdfToResume(doc), layout: layoutFacts(doc), original };
};

/**
 * Read an uploaded resume. Files ending in .json are JSON Resume; anything else is read as a PDF.
 * @param file - the uploaded file
 * @returns the resume, or an error (a key under "read" in common.json)
 */
export const readResumeFile = (file: File): Promise<ReadFile> =>
  file.name.toLowerCase().endsWith(".json") ? readJson(file) : readPdf(file);
