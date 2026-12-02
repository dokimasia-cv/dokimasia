import type { Resume } from "../resume/types";
import { REGIONS } from "./region";
import { Tally, type GradeOptions, type LayoutFacts, type Score } from "./types";

export function ats(resume: Resume, layout: LayoutFacts, opts: GradeOptions): Score {
  const t = new Tally(100);
  if (layout.imageOnly) t.add("image-only", -60, "No selectable text. An ATS sees a blank page. Export from the source, not a scan.");
  if (layout.columns) t.add("columns", -20, "Multi-column layout. Many parsers read straight across both columns.");
  if (layout.contactInMargin) t.add("contact-margin", -10, "Contact details sit in the page header/footer zone, which some parsers skip.");
  const max = REGIONS[opts.region].maxPages[opts.docType];
  if (layout.pages > max) t.add("pages", -5 * (layout.pages - max), `${layout.pages} pages.`);
  if (layout.hasPhoto) t.add("photo", -5, "Images can confuse parsers.");
  if (!resume.basics.email) t.add("no-email", -10, "Parser could not find an email.");
  if (!resume.work?.length) t.add("no-work", -10, "Parser could not find an experience section.");
  if (!resume.education?.length) t.add("no-education", -5, "Parser could not find an education section.");
  if (!resume.skills?.length) t.add("no-skills", -5, "Parser could not find a skills section.");
  return t.result();
}
