/**
 * @file src/lib/grade/rules/certs.ts
 * @desc Rules for certifications: lapsed, undated, in progress or buried below the fold.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { CERT, expiresAt, resumeCerts } from "../../certs";
import { SECTIONS } from "../../resume/types";
import { W } from "../weights";
import { capped, finding, rule } from "./types";

const SRC = "Research: Certifications";
const PENDING =
  /\b(?:in progress|pursuing|studying for|working towards?|preparing for|expected|candidate)\b/i;
const YEAR = /\b(?:19|20)\d{2}\b/g;
const HAS_YEAR = /\b(?:19|20)\d{2}\b/;
// Renewed in place by yearly dues, CPE or a state licence renewal: people list the
// year they earned it, so that date says nothing about whether it is current.
const IN_PLACE = new Set([
  "cfa",
  "cma",
  "cia",
  "cfp",
  "cpa",
  "frm",
  "safe-agilist",
  "safe-ssm",
  "nclex-rn",
  "nclex-pn",
  "cdl-class-a",
  "cdl-class-b",
  "journeyman-electrician",
  "master-electrician",
  "finra-sie",
  "finra-series-7",
  "finra-series-63",
  "finra-series-65",
  "finra-series-66",
]);
/**
 * Convert a YYYY-MM string to a month count.
 * @param ym - date as YYYY-MM
 * @returns year * 12 + month, with January as 0
 */
const month = (ym: string) => Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7)) - 1;

export const certRules = [
  rule(
    {
      id: "cert-expired",
      score: "professionalism",
      title: "Certs still current",
      why: "Many certs lapse unless renewed (CompTIA and ISC2 every 3 years, AWS every 3, GitHub every 2). A lapsed cert listed as held reads as careless or misleading, and a posting that requires it is not met.",
      source: SRC,
    },
    (c) => {
      const certs = c.resume.certificates ?? [];
      const out = resumeCerts(c.resume).flatMap((h) => {
        if (h.from !== "section" || IN_PLACE.has(h.id)) return [];
        const date = certs[h.index ?? -1]?.date ?? "";
        // "2021 - 2027" or a renewal year already there: the latest year is the one that counts.
        const years = (date.match(YEAR) ?? []).map(Number);
        if (years.length > 1 || /\b(?:renew|valid|expir)/i.test(date)) return [];
        const end = expiresAt(date, CERT.get(h.id)?.renewYears);
        return end && month(end) < c.month
          ? [{ path: `certificates[${h.index}]`, name: CERT.get(h.id)?.name ?? h.id, end }]
          : [];
      });
      if (!out.length) return [];
      return [
        finding(
          "cert-expired",
          capped(out.length, W["cert-expired"], W["cert-expired-cap"]),
          `${out.map((o) => o.name).join(", ")} ${out.length > 1 ? "look" : "looks"} lapsed by the date given. If you renewed, show the renewal or expiry date; if not, drop it or mark it expired.`,
          out.map((o) => `expired ${o.end}`).join(", "),
          { paths: out.map((o) => o.path) },
        ),
      ];
    },
  ),
  rule(
    {
      id: "cert-undated",
      score: "professionalism",
      title: "Certs name the issuer and date",
      why: "A reader checks a cert by issuer and year, and a date shows whether it is current. Without them a cert is hard to believe.",
      source: SRC,
    },
    (c) => {
      const bad = (c.resume.certificates ?? [])
        .map((x, i) => ({ x, i }))
        .filter(
          ({ x }) =>
            x.name?.trim() && !PENDING.test(x.name) && (!x.issuer?.trim() || !x.date?.trim()),
        );
      if (!bad.length) return [];
      return [
        finding(
          "cert-undated",
          capped(bad.length, W["cert-undated"], W["cert-undated-cap"]),
          `${bad.length} cert${bad.length > 1 ? "s lack" : " lacks"} an issuer or date.`,
          bad.map(({ x }) => x.name).join(", "),
          { paths: bad.map(({ i }) => `certificates[${i}]`) },
        ),
      ];
    },
  ),
  rule(
    {
      id: "cert-in-progress",
      score: "professionalism",
      title: "Certs in progress have a date",
      why: '"In progress" with no exam date can mean years away. A target month tells the reader it is real.',
      source: SRC,
    },
    (c) => {
      const bad = (c.resume.certificates ?? [])
        .map((x, i) => ({ x, i }))
        .filter(
          ({ x }) =>
            PENDING.test(`${x.name ?? ""}`) && !x.date?.trim() && !HAS_YEAR.test(x.name ?? ""),
        );
      if (!bad.length) return [];
      return [
        finding(
          "cert-in-progress",
          W["cert-in-progress"],
          `${bad.map(({ x }) => x.name).join(", ")}: give the month you expect to sit the exam.`,
          undefined,
          { paths: bad.map(({ i }) => `certificates[${i}]`) },
        ),
      ];
    },
  ),
  rule(
    {
      id: "cert-buried",
      score: "professionalism",
      title: "Required certs near the top",
      why: "Early in a career a licence or required cert is often the strongest thing on the page, and postings that require one are screened for it first.",
      source: "Deming et al. (2016)",
    },
    (c) => {
      if (!["new-grad", "early", "changer", "student"].includes(c.stage)) return [];
      const held = resumeCerts(c.resume).filter(
        (h) => h.from === "section" && CERT.get(h.id)?.signal === "required",
      );
      if (!held.length) return [];
      const order = c.resume.meta?.dokimasia?.sectionOrder ?? [];
      const full = [...order, ...SECTIONS.filter((s) => !order.includes(s))].filter(
        (s) => (c.resume[s]?.length ?? 0) > 0,
      );
      // Below the second filled section is usually off the first screen of page one.
      return full.indexOf("certificates") > 1
        ? [
            finding(
              "cert-buried",
              W["cert-buried"],
              `${CERT.get(held[0].id)?.name} is required for some jobs (${CERT.get(held[0].id)?.required?.by}). Move certifications up so a screener sees it first.`,
              undefined,
              { paths: ["certificates"] },
            ),
          ]
        : [];
    },
  ),
];
