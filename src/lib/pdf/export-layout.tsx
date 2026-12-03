import { pdf } from "@react-pdf/renderer";
import { layoutFacts } from "@/lib/grade/layout";
import type { LayoutFacts } from "@/lib/grade/types";
import { ClassicPdf } from "@/lib/render/pdf-classic";
import type { Resume } from "@/lib/resume/types";
import { extractPdf } from "./extract";

// Layout facts for the PDF Dokimasia would export, for resumes that came without one
// (the sample, a JSON file, a blank start). The ATS score then grades that export.
export async function exportLayout(resume: Resume): Promise<LayoutFacts> {
  const blob = await pdf(<ClassicPdf resume={resume} />).toBlob();
  return layoutFacts(await extractPdf(await blob.arrayBuffer()));
}
