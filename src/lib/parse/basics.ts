/**
 * @file src/lib/parse/basics.ts
 * @desc Reads the header above the first section into the contact details: name, headline, email,
 *       phone, location and profile links.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { alternation, CONTACT_LABELS, CV_TITLES, fold, foldSame } from "../lang";
import type { Resume } from "../resume/types";
import { clean, EMAIL, joinWrapped, ROLE, urlOf } from "./entries";
import type { Line } from "./lines";

const PHONE = /\+?(?:\(\d|\d)[\d ().-]{7,}\d/;
const SEPARATOR = /^[|•·,]$/;

const NETWORKS: Record<string, string> = {
  github: "GitHub",
  linkedin: "LinkedIn",
  gitlab: "GitLab",
  x: "X",
  twitter: "Twitter",
};

// "Teléfono: ...", "E-Mail: ...": a contact label in any language, dropped before the value.
const LABEL = new RegExp(`^(?:${alternation(CONTACT_LABELS)})\\s*:\\s*`, "i");

/**
 * Drop a leading contact label, matched without accents.
 * @param p - one header part
 * @returns the part without its label
 */
const unlabel = (p: string): string => p.slice(foldSame(p).match(LABEL)?.[0].length ?? 0);

/**
 * Fill the resume's basics from the header lines: name, email, phone, website, profiles, location, headline and summary.
 * @param header - lines before the first section heading
 * @param resume - the resume to fill in
 * @param size - the body font size
 */
export const basicsFrom = (header: Line[], resume: Resume, size: number) => {
  const basics = resume.basics;
  if (!header.length) return;
  // A European CV can put "Curriculum Vitae" or "Lebenslauf" above the name, in the biggest type.
  const named = header.filter(
    (l) =>
      !CV_TITLES.includes(
        fold(l.text)
          .replace(/[^a-z ]/g, "")
          .trim(),
      ),
  );
  if (!named.length) return;
  const nameLine = named.reduce((a, b) => (b.size > a.size ? b : a));
  // The name is the largest cell on that line: it can sit right of a contact cell ("Telephone: ... | Name").
  const nameIndex = nameLine.cells.reduce(
    (best, c, i) => (c.size > nameLine.cells[best].size ? i : best),
    0,
  );
  basics.name = clean(nameLine.cells[nameIndex].text);

  const summary: string[] = [];
  for (const full of named) {
    // The name line can carry contact cells too (sb2nov: "Name | Email: ...").
    const line =
      full === nameLine ? { ...full, cells: full.cells.filter((_, i) => i !== nameIndex) } : full;
    if (!line.cells.length) continue;
    const parts = line.cells
      .flatMap((c) => c.text.split(/\s+[|•·]\s+|\s{2,}/))
      .map((p) => unlabel(clean(p)))
      .filter(Boolean);
    const contact = parts.some((p) => EMAIL.test(p) || urlOf(p) || PHONE.test(p));
    if (contact) {
      for (const p of parts) {
        if (SEPARATOR.test(p)) continue;
        const email = p.match(EMAIL)?.[0];
        if (email) basics.email ??= email;
        else if (/github\.com|linkedin\.com|gitlab\.com|x\.com|twitter\.com/i.test(p)) {
          const url = urlOf(p) ?? p;
          const network = p.match(/(github|linkedin|gitlab|x|twitter)\.com/i)?.[1] ?? "";
          (basics.profiles ??= []).push({
            network: NETWORKS[network.toLowerCase()] ?? network,
            username: url.split("/").filter(Boolean).pop(),
            url,
          });
        } else if (urlOf(p)) basics.url ??= urlOf(p);
        else if (PHONE.test(p)) basics.phone ??= p.match(PHONE)?.[0];
        else basics.location ??= { address: p };
      }
    } else if (!basics.label && line.size >= size && summary.length === 0) {
      // The title can be any cell ("24 High St, Town | Senior Engineer"): prefer the one that reads like a job.
      const roleAt = line.cells.findIndex((c) => ROLE.test(c.text));
      const at = roleAt > 0 && !ROLE.test(line.cells[0].text) ? roleAt : 0;
      const [label, ...after] = line.cells[at].text.split(/\s+·\s+/);
      basics.label = clean(label);
      const rest = [...after, ...line.cells.filter((_, i) => i !== at).map((c) => c.text)]
        .map(clean)
        .filter(Boolean);
      if (rest.length) basics.location ??= { address: rest.join(", ") };
    } else {
      summary.push(line.text);
    }
  }
  if (summary.length) basics.summary = joinWrapped(summary);
};
