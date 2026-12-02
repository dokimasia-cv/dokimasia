"use client";

import type { Basics, Education, Profile, Project, Resume, Skill, Work } from "@/lib/resume/types";
import { Area, Entries, Field, Lines, List } from "./fields";

// Strips blank lines and items the textarea helpers keep while typing.
export function tidy(r: Resume): Resume {
  const clean = (xs?: string[]) => {
    const out = xs?.map((x) => x.trim()).filter(Boolean);
    return out?.length ? out : undefined;
  };
  return {
    ...r,
    work: r.work?.map((w) => ({
      ...w,
      highlights: clean(w.highlights),
      engagements: w.engagements?.map((e) => ({ ...e, highlights: clean(e.highlights) })),
    })),
    projects: r.projects?.map((p) => ({ ...p, highlights: clean(p.highlights), keywords: clean(p.keywords) })),
    skills: r.skills?.map((s) => ({ ...s, keywords: clean(s.keywords) })),
  };
}

export function ResumeForm({ resume, onChange }: { resume: Resume; onChange: (r: Resume) => void }) {
  const b = resume.basics;
  const setB = (patch: Partial<Basics>) => onChange({ ...resume, basics: { ...b, ...patch } });
  const set = <K extends keyof Resume>(key: K, value: Resume[K]) => onChange({ ...resume, [key]: value });

  return (
    <div className="space-y-6">
      <section className="grid gap-2 sm:grid-cols-2">
        <Field label="name" value={b.name} onChange={(name) => setB({ name })} />
        <Field label="headline" value={b.label} onChange={(label) => setB({ label })} />
        <Field label="email" value={b.email} onChange={(email) => setB({ email })} />
        <Field label="phone" value={b.phone} onChange={(phone) => setB({ phone })} />
        <Field label="website" value={b.url} onChange={(url) => setB({ url })} />
        <Field label="location" value={b.location?.address ?? b.location?.city} onChange={(address) => setB({ location: address ? { ...b.location, address } : undefined })} />
        <Area label="summary" value={b.summary} onChange={(summary) => setB({ summary })} />
        <List
          label="bold keywords, bolded everywhere they appear"
          value={resume.meta?.offerready?.emphasis}
          onChange={(emphasis) => onChange({ ...resume, meta: { ...resume.meta, offerready: { ...resume.meta?.offerready, emphasis } } })}
        />
      </section>

      <Entries<Profile>
        title="profiles"
        items={b.profiles}
        onChange={(profiles) => setB({ profiles })}
        blank={{}}
        label={(p) => p.url ?? p.network ?? ""}
        render={(p, put) => (
          <>
            <Field label="network" value={p.network} onChange={(network) => put({ ...p, network })} />
            <Field label="url" value={p.url} onChange={(url) => put({ ...p, url, username: url?.split("/").filter(Boolean).pop() })} />
          </>
        )}
      />

      <Entries<Work>
        title="experience"
        items={resume.work}
        onChange={(w) => set("work", w)}
        blank={{}}
        label={(w) => [w.position, w.name].filter(Boolean).join(" @ ")}
        render={(w, put) => (
          <>
            <WorkFields w={w} put={put} />
            <div className="space-y-2 sm:col-span-2">
              <Field
                label="client engagements heading (optional)"
                value={w.engagementsTitle}
                onChange={(engagementsTitle) => put({ ...w, engagementsTitle })}
              />
              <Entries<Work>
                title="client engagements"
                items={w.engagements}
                onChange={(engagements) => put({ ...w, engagements })}
                blank={{}}
                label={(e) => [e.position, e.name].filter(Boolean).join(" @ ")}
                render={(e, putE) => <WorkFields w={e} put={putE} client />}
              />
            </div>
          </>
        )}
      />

      <Entries<Project>
        title="projects"
        items={resume.projects}
        onChange={(p) => set("projects", p)}
        blank={{}}
        label={(p) => p.name ?? ""}
        render={(p, put) => (
          <>
            <Field label="name" value={p.name} onChange={(name) => put({ ...p, name })} />
            <Field label="url" value={p.url} onChange={(url) => put({ ...p, url })} />
            <List label="tech" value={p.keywords} onChange={(keywords) => put({ ...p, keywords })} />
            <Area label="description" value={p.description} onChange={(description) => put({ ...p, description })} rows={2} />
            <Lines label="highlights" value={p.highlights} onChange={(highlights) => put({ ...p, highlights })} />
          </>
        )}
      />

      <Entries<Skill>
        title="skills"
        items={resume.skills}
        onChange={(s) => set("skills", s)}
        blank={{}}
        label={(s) => s.name ?? s.keywords?.slice(0, 3).join(", ") ?? ""}
        render={(s, put) => (
          <>
            <Field label="group" value={s.name} onChange={(name) => put({ ...s, name })} wide />
            <List label="skills" value={s.keywords} onChange={(keywords) => put({ ...s, keywords })} />
          </>
        )}
      />

      <Entries<Education>
        title="education"
        items={resume.education}
        onChange={(e) => set("education", e)}
        blank={{}}
        label={(e) => e.institution ?? ""}
        render={(e, put) => (
          <>
            <Field label="institution" value={e.institution} onChange={(institution) => put({ ...e, institution })} wide />
            <Field label="degree" value={e.studyType} onChange={(studyType) => put({ ...e, studyType })} />
            <Field label="area" value={e.area} onChange={(area) => put({ ...e, area })} />
            <Field label="start" value={e.startDate} onChange={(startDate) => put({ ...e, startDate })} />
            <Field label="end" value={e.endDate} onChange={(endDate) => put({ ...e, endDate })} />
            <Field label="gpa" value={e.score} onChange={(score) => put({ ...e, score })} />
          </>
        )}
      />
    </div>
  );
}

function WorkFields({ w, put, client }: { w: Work; put: (w: Work) => void; client?: boolean }) {
  return (
    <>
      <Field label={client ? "role (optional)" : "position"} value={w.position} onChange={(position) => put({ ...w, position })} />
      <Field label={client ? "client" : "company"} value={w.name} onChange={(name) => put({ ...w, name })} />
      <Field label="start (YYYY-MM)" value={w.startDate} onChange={(startDate) => put({ ...w, startDate })} />
      <Field label="end (blank = present)" value={w.endDate} onChange={(endDate) => put({ ...w, endDate })} />
      <Field label="url" value={w.url} onChange={(url) => put({ ...w, url })} wide />
      <Area label="summary" value={w.summary} onChange={(summary) => put({ ...w, summary })} rows={2} />
      <Lines label="highlights" value={w.highlights} onChange={(highlights) => put({ ...w, highlights })} />
    </>
  );
}
