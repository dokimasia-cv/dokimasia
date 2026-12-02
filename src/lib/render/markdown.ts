import type { Resume } from "../resume/types";
import { showRange } from "./dates";

export function toMarkdown(r: Resume): string {
  const b = r.basics;
  const out: string[] = [];
  if (b.name) out.push(`# ${b.name}`);
  if (b.label) out.push(`**${b.label}**`);
  const contact = [b.email, b.phone, b.url, ...(b.profiles ?? []).map((p) => p.url ?? p.username), b.location?.address ?? b.location?.city]
    .filter(Boolean)
    .join(" · ");
  if (contact) out.push(contact);
  if (b.summary) out.push("", b.summary);

  if (r.work?.length) {
    out.push("", "## Experience");
    for (const w of r.work) {
      const title = [w.position, w.name].filter(Boolean).join(", ");
      out.push("", `### ${title}`, [showRange(w.startDate, w.endDate), w.url].filter(Boolean).join(" · "));
      if (w.summary) out.push("", w.summary);
      if (w.highlights?.length) out.push("", ...w.highlights.map((h) => `- ${h}`));
      if (w.engagements?.length) {
        if (w.engagementsTitle) out.push("", `**${w.engagementsTitle}**`);
        for (const e of w.engagements) {
          out.push("", `#### ${[e.position, e.name].filter(Boolean).join(", ")}`, [showRange(e.startDate, e.endDate), e.url].filter(Boolean).join(" · "));
          if (e.summary) out.push("", e.summary);
          if (e.highlights?.length) out.push("", ...e.highlights.map((h) => `- ${h}`));
        }
      }
    }
  }
  if (r.projects?.length) {
    out.push("", "## Projects");
    for (const p of r.projects) {
      out.push("", `### ${p.name ?? ""}`, [p.url, p.keywords?.join(", ")].filter(Boolean).join(" · "));
      if (p.description) out.push("", p.description);
      if (p.highlights?.length) out.push("", ...p.highlights.map((h) => `- ${h}`));
    }
  }
  if (r.skills?.length) {
    out.push("", "## Skills", "");
    for (const s of r.skills) out.push(`- ${s.name ? `**${s.name}:** ` : ""}${(s.keywords ?? []).join(", ")}`);
  }
  if (r.education?.length) {
    out.push("", "## Education", "");
    for (const e of r.education) {
      const degree = [e.studyType, e.area].filter(Boolean).join(", ");
      out.push(`- **${e.institution ?? ""}**${degree ? `, ${degree}` : ""} (${showRange(e.startDate, e.endDate)})`);
    }
  }
  return `${out.join("\n").replace(/\n{3,}/g, "\n\n").trim()}\n`;
}
