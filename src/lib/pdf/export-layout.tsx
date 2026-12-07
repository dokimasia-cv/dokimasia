/**
 * @file src/lib/pdf/export-layout.tsx
 * @desc Works out the layout facts of the PDF this app would export, for resumes that did
 *       not come from a PDF.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { ResumePdf } from "@dokimasia/render";
import { pdf } from "@react-pdf/renderer";
import { layoutFacts } from "@/lib/grade/layout";
import type { LayoutFacts } from "@/lib/grade/types";
import { dateWordsFor, resumeLanguage } from "@/lib/lang";
import type { Resume } from "@/lib/resume/types";
import { extractPdf } from "./extract";

/**
 * Render the resume to a PDF in memory and read its layout back, for resumes that came without one (the sample, a JSON file, a blank start). The ATS score then grades that export.
 * @param resume - the resume to render
 * @returns layout facts of the rendered PDF
 */
export const exportLayout = async (resume: Resume): Promise<LayoutFacts> => {
  const blob = await pdf(
    <ResumePdf resume={resume} dates={dateWordsFor(resumeLanguage(resume))} />,
  ).toBlob();
  return layoutFacts(await extractPdf(await blob.arrayBuffer()));
};
