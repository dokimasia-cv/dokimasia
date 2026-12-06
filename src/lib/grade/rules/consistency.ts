/**
 * @file src/lib/grade/rules/consistency.ts
 * @desc Rules for formatting consistency: job title casing, location format and characters that

 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { mapStrings } from "../../resume/walk";
import { ODD_CHARS } from "../text";
import { W } from "../weights";
import { finding, rule } from "./types";

const SRC = "Research: Static Text Heuristics";
const SMALL = new Set([
  "a",
  "an",
  "and",
  "at",
  "but",
  "by",
  "de",
  "for",
  "in",
  "of",
  "on",
  "or",
  "the",
  "to",
  "van",
  "von",
  "with",
  "&",
]);

/**
 * Tell whether every significant word of a short title has a capital in it (Engineer, iOS, QA)
 * or is a number or symbol. Small words after the first are allowed lowercase.
 * @param title - job title
 * @returns true when the title is in title case
 */
export const isTitleCase = (title: string): boolean => {
  return title
    .split(/[\s/-]+/)
    .filter(Boolean)
    .every(
      (w, i) =>
        (i > 0 && SMALL.has(w.toLowerCase())) || !/^[a-z][^A-Z]*$/.test(w.replace(/^[("']+/, "")),
    );
};

/**
 * Classify how a location is written, so mixed formats can be spotted. Remote, hybrid and on-
 * site entries have no shape.
 * @param loc - location text
 * @returns "City, ST", "City, Region", "City", or an empty string
 */
const shape = (loc: string) =>
  /^(?:remote|hybrid|on-?site)\b/i.test(loc)
    ? ""
    : /,\s*[A-Z]{2}$/.test(loc)
      ? "City, ST"
      : loc.includes(",")
        ? "City, Region"
        : "City";

export const consistencyRules = [
  rule(
    {
      id: "title-case",
      score: "professionalism",
      title: "Job titles capitalised alike",
      why: "'Software Engineer' in one entry and 'software engineer' in the next looks unedited. Titles are scanned first, so the slip is seen.",
      source: "Ladders eye-tracking (2018)",
    },
    (c) => {
      const titles = (c.resume.work ?? [])
        .flatMap((w, i) => [
          { t: w.position, path: `work[${i}].position` },
          ...(w.engagements ?? []).map((e, k) => ({
            t: e.position,
            path: `work[${i}].engagements[${k}].position`,
          })),
        ])
        .filter(
          (x): x is { t: string; path: string } =>
            !!x.t?.trim() && x.t.trim().split(/\s+/).length <= 6,
        );
      const lower = titles.filter((x) => !isTitleCase(x.t.trim()));
      // Only a mix is a problem; all-lowercase titles are a style.
      if (!lower.length || lower.length === titles.length) return [];
      return [
        finding(
          "title-case",
          W["title-case"],
          "Job titles are capitalised differently from each other.",
          lower.map((x) => x.t).join(", "),
          { paths: lower.map((x) => x.path), fix: "title-case" },
        ),
      ];
    },
  ),
  rule(
    {
      id: "location-format",
      score: "professionalism",
      title: "Locations written alike",
      why: "'Austin, TX' beside 'Seattle, Washington' or a bare 'Boston' is a small slip that a careful reader counts.",
      source: SRC,
    },
    (c) => {
      const locs = (c.resume.work ?? [])
        .map((w, i) => ({ loc: w.location?.trim() ?? "", path: `work[${i}]` }))
        .filter((l) => l.loc && shape(l.loc));
      const shapes = [...new Set(locs.map((l) => shape(l.loc)))];
      if (locs.length < 2 || shapes.length < 2) return [];
      const common = shapes
        .map((s) => ({ s, n: locs.filter((l) => shape(l.loc) === s).length }))
        .sort((a, b) => b.n - a.n)[0].s;
      const odd = locs.filter((l) => shape(l.loc) !== common);
      return [
        finding(
          "location-format",
          W["location-format"],
          `Work locations use different formats. Most are "${common}".`,
          odd.map((l) => l.loc).join("; "),
          { paths: odd.map((l) => l.path) },
        ),
      ];
    },
  ),
  rule(
    {
      id: "odd-chars",
      score: "professionalism",
      title: "Plain characters",
      why: "Zero-width characters, ligatures and icon glyphs come along when text is copied from a PDF or a design tool. They break search and keyword matching.",
      source: "Research: ATS Internals",
    },
    (c) => {
      const kinds = new Set<string>();
      const paths: string[] = [];
      mapStrings(c.resume, (v, path) => {
        // Icon glyphs from a PDF are scored once, under ATS.
        const hit = ODD_CHARS.filter(
          ([kind, re]) => !(kind === "icon-font glyph" && c.layout?.glyphs) && v.search(re) >= 0,
        );
        if (hit.length) paths.push(path);
        for (const [kind] of hit) kinds.add(kind);
      });
      return paths.length
        ? [
            finding(
              "odd-chars",
              W["odd-chars"],
              "Hidden or special characters in the text.",
              [...kinds].join(", "),
              { paths, fix: "clean-text" },
            ),
          ]
        : [];
    },
  ),
];
