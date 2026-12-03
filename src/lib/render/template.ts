import { SECTIONS, type DocType, type Region, type Resume, type SectionKey } from "../resume/types";

// A template is data, not a component: one renderer (pdf.tsx) reads it. That keeps
// presets cheap to add, lets people tune their own, and lets a resume file carry
// the exact look it was exported with (meta.dokimasia.template).

/** The PDF standard fonts: every viewer has them, so nothing is embedded or downloaded. */
export const FONTS = {
  helvetica: { regular: "Helvetica", bold: "Helvetica-Bold" },
  times: { regular: "Times-Roman", bold: "Times-Bold" },
  courier: { regular: "Courier", bold: "Courier-Bold" },
} as const;
export type FontId = keyof typeof FONTS;

export type Template = {
  /** Preset id, or "custom". */
  id: string;
  name: string;
  /** Resumes and CVs are different documents: a template is made for one of them, or both. */
  for: DocType | "both";
  font: { body: FontId; heading: FontId; size: number };
  /** "auto" is Letter in the US and Canada, A4 elsewhere. */
  page: { size: "auto" | "LETTER" | "A4"; x: number; y: number };
  /** Hex colour for links, and for headings when `headings.color` is "accent". */
  accent: string;
  headings: { style: "rule" | "plain" | "caps"; color: "text" | "accent" };
  header: "center" | "left";
  density: "normal" | "compact";
  /** Default section order, before any order the person set. CVs lead with education. */
  order?: SectionKey[];
};

const CLASSIC: Template = {
  id: "classic",
  name: "Classic",
  for: "resume",
  font: { body: "helvetica", heading: "helvetica", size: 9 },
  page: { size: "auto", x: 24, y: 20 },
  accent: "#1a4fb5",
  headings: { style: "rule", color: "text" },
  header: "center",
  density: "normal",
};

// Resume presets: one or two pages, experience first. CV presets: longer documents
// that lead with education, publications and awards. They never mix in the picker.
export const PRESETS: Record<string, Template> = {
  classic: CLASSIC,
  compact: { ...CLASSIC, id: "compact", name: "Compact", font: { ...CLASSIC.font, size: 8.5 }, page: { size: "auto", x: 18, y: 16 }, density: "compact" },
  modern: { ...CLASSIC, id: "modern", name: "Modern", accent: "#0f766e", headings: { style: "caps", color: "accent" }, header: "left" },
  serif: { ...CLASSIC, id: "serif", name: "Serif", font: { body: "times", heading: "times", size: 10 }, accent: "#7c2d12" },
  mono: { ...CLASSIC, id: "mono", name: "Mono", font: { body: "courier", heading: "courier", size: 8.5 }, accent: "#1f2937", headings: { style: "caps", color: "text" }, header: "left" },
  cv: {
    id: "cv",
    name: "CV",
    for: "cv",
    font: { body: "helvetica", heading: "helvetica", size: 9.5 },
    page: { size: "auto", x: 36, y: 32 },
    accent: "#1e3a8a",
    headings: { style: "caps", color: "accent" },
    header: "left",
    density: "normal",
  },
  academic: {
    id: "academic",
    name: "Academic CV",
    for: "cv",
    font: { body: "times", heading: "times", size: 10.5 },
    page: { size: "auto", x: 54, y: 48 },
    accent: "#111111",
    headings: { style: "rule", color: "text" },
    header: "center",
    density: "normal",
    order: ["education", "publications", "work", "awards", "projects", "certificates", "skills", "languages", "volunteer", "interests"],
  },
};

/** The default preset for a document type. */
export function defaultTemplate(docType: DocType): Template {
  return Object.values(PRESETS).find((t) => t.for === docType) ?? CLASSIC;
}

/** Presets offered for a document type. */
export function presetsFor(docType: DocType): Template[] {
  return Object.values(PRESETS).filter((t) => t.for === docType || t.for === "both");
}

export function pageSize(t: Template, region?: Region): "LETTER" | "A4" {
  if (t.page.size !== "auto") return t.page.size;
  return !region || region === "us" || region === "ca" ? "LETTER" : "A4";
}

const HEX = /^#[0-9a-f]{6}$/i;
const num = (v: unknown, lo: number, hi: number) => typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi;
const oneOf = <T extends string>(v: unknown, xs: readonly T[]): v is T => typeof v === "string" && (xs as readonly string[]).includes(v);
const fontId = (v: unknown): v is FontId => oneOf(v, Object.keys(FONTS) as FontId[]);

/** A template from untrusted input (an imported file, an API body), or null. Unknown keys are dropped. */
export function parseTemplate(x: unknown): Template | null {
  if (!x || typeof x !== "object") return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- every field is checked below before use
  const o = x as Record<string, any>;
  const ok =
    typeof o.id === "string" && /^[a-z0-9-]{1,40}$/.test(o.id) &&
    typeof o.name === "string" && o.name.length > 0 && o.name.length <= 60 &&
    oneOf(o.for, ["resume", "cv", "both"] as const) &&
    fontId(o.font?.body) && fontId(o.font?.heading) && num(o.font?.size, 7, 13) &&
    oneOf(o.page?.size, ["auto", "LETTER", "A4"] as const) && num(o.page?.x, 12, 72) && num(o.page?.y, 12, 72) &&
    typeof o.accent === "string" && HEX.test(o.accent) &&
    oneOf(o.headings?.style, ["rule", "plain", "caps"] as const) && oneOf(o.headings?.color, ["text", "accent"] as const) &&
    oneOf(o.header, ["center", "left"] as const) &&
    oneOf(o.density, ["normal", "compact"] as const) &&
    (o.order === undefined || (Array.isArray(o.order) && o.order.length <= SECTIONS.length && new Set(o.order).size === o.order.length && o.order.every((k: unknown) => oneOf(k, SECTIONS))));
  if (!ok) return null;
  return {
    id: o.id,
    name: o.name,
    for: o.for,
    font: { body: o.font.body, heading: o.font.heading, size: o.font.size },
    page: { size: o.page.size, x: o.page.x, y: o.page.y },
    accent: o.accent.toLowerCase(),
    headings: { style: o.headings.style, color: o.headings.color },
    header: o.header,
    density: o.density,
    ...(o.order ? { order: [...o.order] } : {}),
  };
}

// Sorted keys at every level, so the same template always gives the same text.
function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonical).join(",")}]`;
  if (v && typeof v === "object")
    return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canonical((v as Record<string, unknown>)[k])}`).join(",")}}`;
  return JSON.stringify(v);
}

/** "sha256:<hex>" of the template's canonical JSON. Same look, same hash. */
export async function templateHash(t: Template): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonical(t)));
  return `sha256:${[...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
}

/** The template a resume asks for in `meta.dokimasia.template`, else the default for its
 * document type. A resume template is never used for a CV, or the other way round. */
export function templateOf(resume: Resume): Template {
  const m = resume.meta?.dokimasia;
  const docType: DocType = m?.docType === "cv" ? "cv" : "resume";
  const fits = (t: Template | null): t is Template => !!t && (t.for === docType || t.for === "both");
  const want = m?.template;
  const custom = want?.spec ? parseTemplate(want.spec) : null;
  if (fits(custom)) return custom;
  const preset = typeof want?.id === "string" && Object.hasOwn(PRESETS, want.id) ? PRESETS[want.id] : null;
  if (fits(preset)) return preset;
  return defaultTemplate(docType);
}

/** What goes in `meta.dokimasia.template`: presets by id and hash, custom ones with their spec too. */
export async function templateMeta(t: Template): Promise<TemplateRef> {
  const hash = await templateHash(t);
  return Object.hasOwn(PRESETS, t.id) && PRESETS[t.id] === t ? { id: t.id, hash } : { id: "custom", hash, spec: t };
}

export type TemplateRef = { id: string; hash: string; spec?: unknown };
