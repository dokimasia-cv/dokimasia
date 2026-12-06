/**
 * @file src/lib/parse/to-resume.ts
 * @desc Turns parsed PDF lines into a JSON Resume: picks the LinkedIn or general reader, sends each
 *       section to its reader and records the order sections came in.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { PdfDoc } from "../pdf/types";
import { liftEmphasis } from "../render/emphasis";
import type { Resume, SectionKey, Volunteer } from "../resume/types";
import { basicsFrom } from "./basics";
import { splitColumns } from "./columns";
import { joinWrapped } from "./entries";
import { type Line, toLines } from "./lines";
import { isLinkedIn, readLinkedIn } from "./linkedin";
import {
  certificatesFrom,
  educationFrom,
  projectsFrom,
  skillsFrom,
  workFrom,
} from "./section-readers";
import { bodySize, splitSections } from "./sections";

/**
 * Parse an extracted PDF into a Resume, using the LinkedIn reader for LinkedIn exports and the general reader otherwise.
 * @param doc - the extracted PDF
 * @returns the parsed resume
 */
export const pdfToResume = (doc: PdfDoc): Resume => {
  if (isLinkedIn(doc)) return readLinkedIn(doc);
  return linesToResume(splitColumns(doc).flatMap(toLines));
};

const ORDERED: Partial<Record<string, SectionKey>> = {
  work: "work",
  education: "education",
  skills: "skills",
  projects: "projects",
  languages: "languages",
  certificates: "certificates",
  awards: "awards",
  volunteer: "volunteer",
};

/**
 * Split lines into sections and read each one into the matching part of a Resume, recording the order the sections came in.
 * @param lines - lines in reading order
 * @returns the parsed resume
 */
export const linesToResume = (lines: Line[]): Resume => {
  const { header, sections } = splitSections(lines);
  const resume: Resume = { basics: {} };
  basicsFrom(header, resume, bodySize(lines));

  for (const { name, lines: body } of sections) {
    if (!body.length) continue;
    switch (name) {
      case "summary":
        resume.basics.summary = [resume.basics.summary, joinWrapped(body.map((l) => l.text))]
          .filter(Boolean)
          .join(" ");
        break;
      case "work":
        (resume.work ??= []).push(...workFrom(body));
        break;
      case "volunteer":
        (resume.volunteer ??= []).push(
          ...workFrom(body).map(
            ({ name, position, url, startDate, endDate, summary, highlights }) => {
              const v: Volunteer = {
                organization: name,
                position,
                url,
                startDate,
                endDate,
                summary,
                highlights,
              };
              return Object.fromEntries(
                Object.entries(v).filter(([, x]) => x !== undefined),
              ) as Volunteer;
            },
          ),
        );
        break;
      case "education":
        (resume.education ??= []).push(...educationFrom(body));
        break;
      case "skills":
        (resume.skills ??= []).push(...skillsFrom(body));
        break;
      case "projects":
        (resume.projects ??= []).push(...projectsFrom(body));
        break;
      case "languages":
        resume.languages = body
          .flatMap((l) => l.text.split(/\s*[,|•·]\s*/))
          .filter(Boolean)
          .map((language) => ({ language }));
        break;
      case "certificates":
        (resume.certificates ??= []).push(...certificatesFrom(body));
        break;
      case "awards":
        resume.awards = body.map((l) => ({ title: l.cells[0].text }));
        break;
      default:
        break;
    }
  }
  // The order sections came in, so the renderers and the section-order check can use it.
  const order = [
    ...new Set(
      sections
        .filter((s) => s.lines.length)
        .map((s) => ORDERED[s.name])
        .filter((k): k is SectionKey => !!k),
    ),
  ];
  if (order.length > 1) resume.meta = { dokimasia: { sectionOrder: order } };
  return liftEmphasis(resume);
};
