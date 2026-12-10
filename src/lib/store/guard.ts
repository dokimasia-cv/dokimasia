/**
 * @file src/lib/store/guard.ts
 * @desc Guards for untrusted resume data from files, the JSON box, share links and
 *       IndexedDB: bounded size and depth, no prototype keys, and every known field forced
 *       to its expected type.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { LayoutFacts } from "../grade";
import { safeHref } from "../portfolio/url";
import type { Resume } from "../resume/types";
import type { SavedResume } from "./db";

// Largest JSON resume file worth reading. Check file.size before file.text().
export const MAX_JSON_BYTES = 2_000_000;
const MAX_DEPTH = 12;
const MAX_ARRAY = 500;
const MAX_KEYS = 200;
const MAX_STRING = 20_000;
const BANNED = new Set(["__proto__", "constructor", "prototype"]);

/**
 * Reduce a value to plain JSON with bounded depth, width and string length, and none of the keys that reach Object.prototype.
 * @param v - the untrusted value
 * @param depth - current nesting depth
 * @returns the clamped value, or undefined when it cannot be kept
 */
export const clamp = (v: unknown, depth = 0): unknown => {
  if (typeof v === "string") return v.length > MAX_STRING ? v.slice(0, MAX_STRING) : v;
  if (typeof v === "number") return Number.isFinite(v) ? v : undefined;
  if (typeof v === "boolean" || v === null) return v;
  if (typeof v !== "object" || depth >= MAX_DEPTH) return undefined;
  if (Array.isArray(v))
    return v
      .slice(0, MAX_ARRAY)
      .map((x) => clamp(x, depth + 1))
      .filter((x) => x !== undefined);
  const out: Record<string, unknown> = {};
  let n = 0;
  for (const k of Object.keys(v)) {
    if (BANNED.has(k) || n++ >= MAX_KEYS) continue;
    const c = clamp((v as Record<string, unknown>)[k], depth + 1);
    if (c !== undefined) out[k] = c;
  }
  return out;
};

type Spec = "s" | "n" | "b" | [Spec] | { [key: string]: Spec };

const S = "s";
const ROLE: { [key: string]: Spec } = {
  name: S,
  position: S,
  location: S,
  url: S,
  startDate: S,
  endDate: S,
  summary: S,
  highlights: [S],
  engagementsTitle: S,
};
const RESUME: Spec = {
  basics: {
    name: S,
    label: S,
    image: S,
    email: S,
    phone: S,
    url: S,
    summary: S,
    location: { city: S, region: S, countryCode: S, address: S },
    profiles: [{ network: S, username: S, url: S }],
  },
  work: [{ ...ROLE, engagements: [{ ...ROLE }] }],
  education: [{ institution: S, area: S, studyType: S, startDate: S, endDate: S, score: S }],
  skills: [{ name: S, level: S, keywords: [S] }],
  projects: [
    { name: S, description: S, url: S, keywords: [S], highlights: [S], startDate: S, endDate: S },
  ],
  awards: [{ title: S, date: S, summary: S }],
  certificates: [{ name: S, issuer: S, date: S }],
  languages: [{ language: S, fluency: S }],
  interests: [{ name: S, keywords: [S] }],
  meta: {
    dokimasia: {
      docType: S,
      region: S,
      stage: S,
      field: S,
      hasPhoto: "b",
      emphasis: [S],
      githubOrgs: [S],
      template: { id: S, hash: S },
      job: {
        id: S,
        title: S,
        company: S,
        url: S,
        location: S,
        remote: "b",
        stack: [S],
        employees: "n",
        employeesAsOf: S,
        req: { required: [S], preferred: [S], years: "n", seniority: S, degree: S },
      },
    },
  },
};
const LAYOUT: Spec = {
  pages: "n",
  columns: "b",
  contactInMargin: "b",
  imageOnly: "b",
  hasPhoto: "b",
  tinyText: "n",
  skillGraphics: "b",
};

/**
 * Force every field the app reads into the type it expects and drop what does not fit. Fields the app does not know are kept as they are.
 * @param v - the value to fit
 * @param spec - the expected shape
 * @returns the fitted value, or undefined
 */
const fitShape = (v: unknown, spec: Spec): unknown => {
  if (spec === "s")
    return typeof v === "string" ? v : typeof v === "number" ? String(v) : undefined;
  if (spec === "n") return typeof v === "number" ? v : undefined;
  if (spec === "b") return typeof v === "boolean" ? v : undefined;
  if (Array.isArray(spec))
    return Array.isArray(v)
      ? v.map((x) => fitShape(x, spec[0])).filter((x) => x !== undefined)
      : undefined;
  if (!v || typeof v !== "object" || Array.isArray(v)) return undefined;
  const out: Record<string, unknown> = { ...v };
  for (const k of Object.keys(spec)) {
    if (!(k in out)) continue;
    const f = fitShape(out[k], spec[k]);
    if (f === undefined) delete out[k];
    else out[k] = f;
  }
  return out;
};

/**
 * Make a resume from a file, the JSON box or storage safe to grade and render. A job target that is incomplete is removed, and its URL must be a safe link.
 * @param raw - the untrusted value
 * @returns a resume with a basics object
 */
export const cleanResume = (raw: unknown): Resume => {
  const r = (fitShape(clamp(raw), RESUME) ?? {}) as Resume;
  r.basics ??= {};
  const or = r.meta?.dokimasia;
  if (or?.job) {
    const { job } = or;
    const url = safeHref(job.url);
    if (
      typeof job.title !== "string" ||
      !Array.isArray(job.req?.required) ||
      !Array.isArray(job.req?.preferred)
    )
      delete or.job;
    else if (url) job.url = url;
    else delete job.url;
  }
  return r;
};

/**
 * Say whether a stored record's PDF should be kept: it must be a PDF blob within the upload cap, with a short key.
 * @param o - the stored record
 * @returns true when the original can be kept
 */
const keepOriginal = (o: Record<string, unknown>): boolean => {
  return (
    typeof Blob !== "undefined" &&
    o.original instanceof Blob &&
    o.original.type === "application/pdf" &&
    o.original.size <= MAX_ORIGINAL_BYTES &&
    typeof o.originalKey === "string" &&
    o.originalKey.length <= 40
  );
};

const MAX_ORIGINAL_BYTES = 20_000_000;

/**
 * Check a stored record. IndexedDB is not trusted: other code on the origin, an old version or a damaged profile may have written it.
 * @param raw - the stored value
 * @returns the saved resume, or null when it is not one
 */
export const cleanRecord = (raw: unknown): SavedResume | null => {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  if (
    typeof o.id !== "string" ||
    !o.id ||
    o.id.length > 100 ||
    !o.resume ||
    typeof o.resume !== "object" ||
    Array.isArray(o.resume)
  )
    return null;
  const layout = fitShape(clamp(o.layout), LAYOUT) as LayoutFacts | undefined;
  const whole =
    layout &&
    typeof layout.pages === "number" &&
    (["columns", "contactInMargin", "imageOnly", "hasPhoto"] as const).every(
      (k) => typeof layout[k] === "boolean",
    );
  return {
    id: o.id,
    name: typeof o.name === "string" && o.name ? o.name.slice(0, 200) : "untitled",
    resume: cleanResume(o.resume),
    layout: whole ? layout : undefined,
    sourceFileName:
      typeof o.sourceFileName === "string" ? o.sourceFileName.slice(0, 255) : undefined,
    ...(keepOriginal(o)
      ? { original: o.original as Blob, originalKey: o.originalKey as string }
      : {}),
    updatedAt: typeof o.updatedAt === "number" && Number.isFinite(o.updatedAt) ? o.updatedAt : 0,
  };
};
