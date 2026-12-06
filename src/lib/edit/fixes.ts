import { canonicalSkill, fixCasing } from "../grade/casing";
import { isTitleCase } from "../grade/rules/consistency";
import { monthIndex } from "../grade/text";
import type { Resume, SectionKey } from "../resume/types";
import { sectionOrder } from "../resume/validate";
import { getAt, mapStrings, setAt } from "../resume/walk";
import { readDate } from "./dates";

export type FixId =
  | "normalise-dates"
  | "tech-casing"
  | "bullet-periods"
  | "strip-pronouns"
  | "clean-text"
  | "sort-chronological"
  | "tidy-urls"
  | "dedupe-skills"
  | "dedupe-links"
  | "title-case"
  | "experience-first";

/** One edit a fix made. `after` is empty when the value was removed. */
export type Change = { fix: FixId; path: string; before: string; after: string };
export type FixResult = { resume: Resume; changes: Change[] };
export type Fix = {
  id: FixId;
  title: string;
  /** Safe fixes change form only and run under "fix all". The rest change layout choices and run one at a time. */
  safe: boolean;
  run: (resume: Resume, only?: readonly string[]) => FixResult;
};

const within = (path: string, only?: readonly string[]) =>
  !only || only.some((o) => path === o || path.startsWith(`${o}[`) || path.startsWith(`${o}.`));
const isBullet = (path: string) => /\.highlights\[\d+\]$/.test(path);
const isProse = (path: string) =>
  isBullet(path) || /(?:^basics|\])\.(?:summary|description)$/.test(path);
const isDate = (path: string) => /\.(?:startDate|endDate|date|releaseDate)$/.test(path);
const isUrl = (path: string) => /(?:^basics|\])\.url$/.test(path);

// Runs `fn` over every string; a returned string (or null to remove the field) becomes a change.
const textFix = (
  id: FixId,
  title: string,
  fn: (value: string, path: string, resume: Resume) => string | null | undefined,
  safe = true,
): Fix => {
  return {
    id,
    title,
    safe,
    run(resume, only) {
      const changes: Change[] = [];
      mapStrings(resume, (value, path) => {
        if (!within(path, only)) return;
        const next = fn(value, path, resume);
        if (next !== undefined && next !== value)
          changes.push({ fix: id, path, before: value, after: next ?? "" });
      });
      let out = resume;
      for (const c of changes)
        out = setAt(out, c.path, c.after === "" && isDate(c.path) ? undefined : c.after);
      return { resume: out, changes };
    },
  };
};

const LIGATURES: Record<string, string> = {
  ﬀ: "ff",
  ﬁ: "fi",
  ﬂ: "fl",
  ﬃ: "ffi",
  ﬄ: "ffl",
  ﬅ: "st",
  ﬆ: "st",
};

export const cleanText = (value: string): string => {
  return value
    .replace(/[​-‍⁠﻿­-�]/g, "")
    .replace(/[ﬀ-ﬆ]/g, (c) => LIGATURES[c])
    .replace(/[  -  　]/g, " ")
    .replace(/[‘’‚′]/g, "'")
    .replace(/[“”„″]/g, '"')
    .replace(/ {2,}/g, " ")
    .replace(/^ +| +$/g, "");
};

export const tidyUrl = (value: string): string | undefined => {
  let url = value.trim();
  if (!/^(?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d+)?(?:[/?#]\S*)?$/i.test(url))
    return undefined;
  url = url.replace(/^(?:https?:\/\/)?/i, "https://");
  const m = url.match(/^https:\/\/([^/?#]+)(.*)$/);
  if (!m) return undefined;
  const rest = m[2].replace(/([?&])utm_[^&#]*&?/g, "$1").replace(/[?&]$/, "");
  return `https://${m[1].toLowerCase()}${rest === "/" ? "" : rest}`;
};

const SMALL = new Set([
  "a",
  "an",
  "and",
  "at",
  "but",
  "by",
  "for",
  "in",
  "of",
  "on",
  "or",
  "the",
  "to",
  "with",
]);

export const titleCase = (title: string): string => {
  return title.replace(/[^\s/-]+/g, (w, i: number) =>
    i > 0 && SMALL.has(w) ? w : /^[a-z][^A-Z]*$/.test(w) ? w[0].toUpperCase() + w.slice(1) : w,
  );
};

const bulletsOf = (resume: Resume): { path: string; text: string }[] => {
  const out: { path: string; text: string }[] = [];
  mapStrings(resume, (text, path) => {
    if (isBullet(path) && text.trim()) out.push({ path, text });
  });
  return out;
};

const ENDS = /[.!?]$/;

type Spanned = { startDate?: string; endDate?: string };
const key = (e: Spanned) => [
  e.endDate ? (monthIndex(e.endDate, true) ?? Infinity) : Infinity,
  monthIndex(e.startDate) ?? 0,
];
const newestFirst = <T extends Spanned>(list: T[]): T[] =>
  list
    .map((e, i) => ({ e, i }))
    .sort((a, b) => key(b.e)[0] - key(a.e)[0] || key(b.e)[1] - key(a.e)[1] || a.i - b.i)
    .map((x) => x.e);

const sortFix = (): Fix => {
  const id = "sort-chronological";
  return {
    id,
    title: "sort entries newest first",
    safe: true,
    run(resume) {
      const changes: Change[] = [];
      let out = resume;
      const sort = (path: string, label: (e: Record<string, string | undefined>) => string) => {
        const list = getAt(out, path) as
          | (Spanned & Record<string, string | undefined>)[]
          | undefined;
        // An undated entry has no place in the order, so a list with one is left alone.
        if (!list || list.length < 2 || list.some((e) => monthIndex(e.startDate) === undefined))
          return;
        const next = newestFirst(list);
        if (next.every((e, i) => e === list[i])) return;
        changes.push({
          fix: id,
          path,
          before: list.map(label).join(" > "),
          after: next.map(label).join(" > "),
        });
        out = setAt(out, path, next);
      };
      sort("work", (e) => e.name ?? e.position ?? "?");
      (out.work ?? []).forEach((_, i) => {
        sort(`work[${i}].engagements`, (e) => e.name ?? e.position ?? "?");
      });
      sort("education", (e) => e.institution ?? "?");
      sort("volunteer", (e) => e.organization ?? "?");
      return { resume: out, changes };
    },
  };
};

const bareUrl = (url?: string) =>
  (url ?? "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/+$/, "");

export const FIXES: Fix[] = [
  textFix(
    "clean-text",
    "remove hidden characters, ligatures, curly quotes and double spaces",
    (v, path) => (isUrl(path) || path === "basics.email" ? v.replace(/[\s​-‍﻿]+/g, "") : cleanText(v)),
  ),
  textFix("normalise-dates", "write dates as YYYY-MM", (v, path) => {
    if (!isDate(path)) return undefined;
    const read = readDate(v);
    return read.ok ? (read.value ?? null) : undefined;
  }),
  textFix("tidy-urls", "use https and tidy links", (v, path) =>
    isUrl(path) ? tidyUrl(v) : undefined,
  ),
  textFix("tech-casing", "fix the capitalisation of tech names", (v, path) =>
    /^(?:skills|projects)\[\d+\]\.keywords\[\d+\]$/.test(path)
      ? canonicalSkill(v)
      : isProse(path)
        ? fixCasing(v)
        : undefined,
  ),
  textFix("strip-pronouns", 'drop a leading "I" from bullets', (v, path) =>
    isProse(path) && path !== "basics.summary" && /^I\s+[a-z]/.test(v)
      ? v.replace(/^I\s+([a-z])/, (_, c: string) => c.toUpperCase())
      : undefined,
  ),
  textFix("bullet-periods", "end every bullet the same way", (v, path, resume) => {
    if (!isBullet(path) || !v.trim()) return undefined;
    const all = bulletsOf(resume);
    const withPeriod = all.filter((b) => ENDS.test(b.text.trim())).length;
    // The majority wins; a tie drops the periods, which is the more common style.
    if (withPeriod * 2 > all.length)
      return ENDS.test(v.trim()) || /[:;,]$/.test(v.trim()) ? undefined : `${v.trimEnd()}.`;
    return /[^.]\.$/.test(v.trim()) ? v.trimEnd().slice(0, -1) : undefined;
  }),
  textFix("title-case", "capitalise job titles the same way", (v, path, resume) => {
    if (
      !/^work\[\d+\](?:\.engagements\[\d+\])?\.position$/.test(path) ||
      v.trim().split(/\s+/).length > 6 ||
      isTitleCase(v.trim())
    )
      return undefined;
    // Only when other titles are already capitalised: all-lowercase titles are a style.
    const titles = (resume.work ?? [])
      .flatMap((w) => [w.position, ...(w.engagements ?? []).map((e) => e.position)])
      .filter((t): t is string => !!t?.trim());
    return titles.some((t) => isTitleCase(t.trim())) ? titleCase(v) : undefined;
  }),
  sortFix(),
  {
    id: "dedupe-skills",
    title: "remove skills listed twice",
    safe: true,
    run(resume) {
      const seen = new Set<string>();
      const changes: Change[] = [];
      const skills = resume.skills?.map((s, i) => {
        if (!s.keywords) return s;
        const kept = s.keywords.filter((k) => {
          const id = k.trim().toLowerCase();
          return !id || (seen.has(id) ? false : (seen.add(id), true));
        });
        if (kept.length === s.keywords.length) return s;
        changes.push({
          fix: "dedupe-skills",
          path: `skills[${i}].keywords`,
          before: s.keywords.join(", "),
          after: kept.join(", "),
        });
        return { ...s, keywords: kept };
      });
      return { resume: changes.length ? { ...resume, skills } : resume, changes };
    },
  },
  {
    id: "dedupe-links",
    title: "remove links listed twice",
    safe: true,
    run(resume) {
      const seen = new Set([bareUrl(resume.basics.url)].filter(Boolean));
      const profiles = resume.basics.profiles ?? [];
      const kept = profiles.filter((p) => {
        const id = bareUrl(p.url);
        return !id || (seen.has(id) ? false : (seen.add(id), true));
      });
      if (kept.length === profiles.length) return { resume, changes: [] };
      const gone = profiles
        .filter((p) => !kept.includes(p))
        .map((p) => p.url ?? "")
        .join(", ");
      return {
        resume: { ...resume, basics: { ...resume.basics, profiles: kept } },
        changes: [{ fix: "dedupe-links", path: "basics.profiles", before: gone, after: "" }],
      };
    },
  },
  {
    id: "experience-first",
    title: "move experience above education",
    safe: false,
    run(resume) {
      const order = sectionOrder(resume);
      if (order.indexOf("work") < order.indexOf("education")) return { resume, changes: [] };
      const next: SectionKey[] = order.filter((k) => k !== "work");
      next.splice(next.indexOf("education"), 0, "work");
      return {
        resume: {
          ...resume,
          meta: { ...resume.meta, dokimasia: { ...resume.meta?.dokimasia, sectionOrder: next } },
        },
        changes: [
          {
            fix: "experience-first",
            path: "meta.dokimasia.sectionOrder",
            before: order.join(", "),
            after: next.join(", "),
          },
        ],
      };
    },
  },
];

const BY_ID = new Map(FIXES.map((f) => [f.id, f]));

export const getFix = (id: string): Fix | undefined => {
  return BY_ID.get(id as FixId);
};

// Runs the named fixes in registry order, each on the result of the one before.
export const applyFixes = (
  resume: Resume,
  ids: readonly string[],
  only?: readonly string[],
): FixResult => {
  const changes: Change[] = [];
  let out = resume;
  for (const fix of FIXES) {
    if (!ids.includes(fix.id)) continue;
    const r = fix.run(out, only);
    out = r.resume;
    changes.push(...r.changes);
  }
  return { resume: out, changes };
};

// Every safe fix that would change something, for the preview before "fix all".
export const previewFixes = (resume: Resume): { fix: Fix; changes: Change[] }[] => {
  const out: { fix: Fix; changes: Change[] }[] = [];
  let current = resume;
  for (const fix of FIXES) {
    if (!fix.safe) continue;
    const r = fix.run(current);
    if (r.changes.length) out.push({ fix, changes: r.changes });
    current = r.resume;
  }
  return out;
};
