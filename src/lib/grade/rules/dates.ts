/**
 * @file src/lib/grade/rules/dates.ts
 * @desc Rules for dates: format, order, future dates, chronology, overlaps, multiple current

 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { msg } from "@/i18n/msg";
import type { GradeContext } from "../context";
import { monthIndex } from "../text";
import { W } from "../weights";
import { capped, finding, rule } from "./types";

const SRC = "Research: Grading Evidence";
const ISO = /^\d{4}(?:-(?:0[1-9]|1[0-2])(?:-(?:0[1-9]|[12]\d|3[01]))?)?$/;
// Roles that normally run beside a main job or a degree.
const SIDE =
  /\b(?:intern|internship|part[- ]time|freelance|founder|co-founder|owner|volunteer|contract|contractor|consultant|assistant|tutor|advisor|adviser|board|mentor|self-employed|fellow|student|research|maintainer|organi[sz]er|instructor|lecturer)\b/i;
const DOCTORATE = /\b(?:ph\.?d|doctor|dphil|md)\b/i;

type Dated = {
  path: string;
  label: string /** Has both a title and an organisation, so its place in the list can be judged. */;
  whole: boolean;
  section: "work" | "education" | "projects" | "volunteer";
  top: boolean;
  start?: string;
  end?: string;
};

/**
 * Flatten work, education and other dated entries into one list with their labels and date
 * ranges.
 * @param c - grade context
 * @returns the dated entries in resume order
 */
const datedEntries = (c: GradeContext): Dated[] => {
  const r = c.resume;
  const out: Dated[] = [];
  (r.work ?? []).forEach((w, i) => {
    out.push({
      path: `work[${i}]`,
      label: [w.position, w.name].filter(Boolean).join(" @ "),
      section: "work",
      top: true,
      whole: !!(w.position && w.name),
      start: w.startDate,
      end: w.endDate,
    });
    (w.engagements ?? []).forEach((e, k) => {
      out.push({
        path: `work[${i}].engagements[${k}]`,
        label: [e.position, e.name].filter(Boolean).join(" @ "),
        section: "work",
        top: false,
        whole: false,
        start: e.startDate,
        end: e.endDate,
      });
    });
  });
  (r.education ?? []).forEach((e, i) => {
    out.push({
      path: `education[${i}]`,
      label: [e.studyType, e.institution].filter(Boolean).join(", "),
      section: "education",
      top: true,
      whole: true,
      start: e.startDate,
      end: e.endDate,
    });
  });
  (r.projects ?? []).forEach((p, i) => {
    out.push({
      path: `projects[${i}]`,
      label: p.name ?? "",
      section: "projects",
      top: true,
      whole: true,
      start: p.startDate,
      end: p.endDate,
    });
  });
  (r.volunteer ?? []).forEach((v, i) => {
    out.push({
      path: `volunteer[${i}]`,
      label: [v.position, v.organization].filter(Boolean).join(" @ "),
      section: "volunteer",
      top: true,
      whole: true,
      start: v.startDate,
      end: v.endDate,
    });
  });
  return out;
};

export const dateRules = [
  rule(
    {
      id: "date-format",
      score: "professionalism",
      source: SRC,
    },
    (c) => {
      const bad = datedEntries(c).flatMap((e) =>
        (["startDate", "endDate"] as const)
          .map((k) => ({ path: `${e.path}.${k}`, value: k === "startDate" ? e.start : e.end }))
          .filter((d) => d.value && !ISO.test(d.value.trim())),
      );
      return bad.length
        ? [
            finding(
              "date-format",
              capped(bad.length, W["date-format"], W["date-format-cap"]),
              msg("rules.date-format.message"),
              bad.map((d) => d.value).join(", "),
              { paths: bad.map((d) => d.path), fix: "normalise-dates" },
            ),
          ]
        : [];
    },
  ),
  rule(
    {
      id: "date-order",
      score: "professionalism",
      source: "Ladders eye-tracking (2018)",
    },
    (c) => {
      const bad = datedEntries(c).filter((e) => {
        const start = monthIndex(e.start);
        const end = monthIndex(e.end, true);
        return start !== undefined && end !== undefined && end < start;
      });
      return bad.length
        ? [
            finding(
              "date-order",
              capped(bad.length, W["date-order"], W["date-order-cap"]),
              msg("rules.date-order.message"),
              bad.map((e) => `${e.label}: ${e.start} to ${e.end}`).join("; "),
              { paths: bad.map((e) => `${e.path}.endDate`) },
            ),
          ]
        : [];
    },
  ),
  rule(
    {
      id: "date-future",
      score: "professionalism",
      source: SRC,
    },
    (c) => {
      const bad = datedEntries(c).filter(
        (e) =>
          e.section !== "education" &&
          (monthIndex(e.start) ?? 0) > c.month &&
          !/\bincoming\b/i.test(e.label),
      );
      return bad.length
        ? [
            finding(
              "date-future",
              W["date-future"],
              msg("rules.date-future.message"),
              bad.map((e) => `${e.label}: ${e.start}`).join("; "),
              { paths: bad.map((e) => `${e.path}.startDate`) },
            ),
          ]
        : [];
    },
  ),
  rule(
    {
      id: "chronology",
      score: "professionalism",
      source: "Ladders eye-tracking (2018)",
    },
    (c) =>
      (["work", "education"] as const).flatMap((section) => {
        const list = datedEntries(c).filter(
          (e) => e.section === section && e.top && e.whole && monthIndex(e.start) !== undefined,
        );
        if (list.length < 2) return [];
        const ends = list.map((e) => (e.end ? (monthIndex(e.end, true) ?? Infinity) : Infinity));
        const starts = list.map((e) => monthIndex(e.start) ?? 0);
        const sorted = (ns: number[]) => ns.every((n, i) => i === 0 || ns[i - 1] >= n);
        // Sorting by end date or by start date are both accepted.
        if (sorted(ends) || sorted(starts)) return [];
        const at = ends.findIndex((n, i) => i > 0 && ends[i - 1] < n);
        return [
          finding(
            "chronology",
            W.chronology,
            msg("rules.chronology.message", { section }),
            list[at]?.label,
            { paths: [section], fix: "sort-chronological" },
          ),
        ];
      }),
  ),
  rule(
    {
      id: "overlap",
      score: "flag",
    },
    (c) => {
      if (c.stage === "student") return [];
      const list = datedEntries(c).filter(
        (e) =>
          e.section === "work" &&
          e.top &&
          e.whole &&
          monthIndex(e.start) !== undefined &&
          !SIDE.test(e.label),
      );
      const out = [];
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          const [a, b] = [list[i], list[j]];
          const overlap =
            Math.min(monthIndex(a.end, true) ?? c.month, monthIndex(b.end, true) ?? c.month) -
            Math.max(monthIndex(a.start) ?? 0, monthIndex(b.start) ?? 0);
          if (overlap >= 6)
            out.push(
              finding(
                "overlap",
                0,
                msg("rules.overlap.message", { n: overlap }),
                `${a.label} / ${b.label}`,
                { paths: [a.path, b.path] },
              ),
            );
        }
      }
      return out.slice(0, 2);
    },
  ),
  rule(
    {
      id: "multi-present",
      score: "flag",
    },
    (c) => {
      const open = datedEntries(c).filter(
        (e) => e.section === "work" && e.top && e.whole && e.start && !e.end,
      );
      return open.length >= 3
        ? [
            finding(
              "multi-present",
              0,
              msg("rules.multi-present.message", { n: open.length }),
              open.map((e) => e.label).join("; "),
              { paths: open.map((e) => `${e.path}.endDate`) },
            ),
          ]
        : [];
    },
  ),
  rule(
    {
      id: "timeline",
      score: "flag",
    },
    (c) => {
      const year = Math.floor(c.month / 12);
      return datedEntries(c).flatMap((e) => {
        const start = monthIndex(e.start);
        const end = monthIndex(e.end, true);
        const years = [start, end]
          .filter((n): n is number => n !== undefined)
          .map((n) => Math.floor(n / 12));
        if (years.some((y) => y < 1950 || y > year + 8))
          return [
            finding(
              "timeline",
              0,
              msg("rules.timeline.message"),
              `${e.label}: ${[e.start, e.end].filter(Boolean).join(" to ")}`,
              { paths: [e.path] },
            ),
          ];
        const span = start !== undefined ? ((end ?? c.month) - start) / 12 : 0;
        if (e.section === "education" && end !== undefined && span > 8 && !DOCTORATE.test(e.label))
          return [
            finding(
              "timeline",
              0,
              msg("rules.timeline.message2", { years: Math.round(span) }),
              e.label,
              { paths: [e.path] },
            ),
          ];
        return [];
      });
    },
  ),
];
