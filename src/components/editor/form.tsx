"use client";

import { memo, useCallback } from "react";
import { checkEmail, checkPhone, checkUrl } from "@/lib/edit/validate";
import type { Award, Basics, Certificate, Education, Interest, Language, Profile, Project, Publication, Resume, SectionKey, Skill, Volunteer, Work } from "@/lib/resume/types";
import { sectionOrder } from "@/lib/resume/validate";
import { Bullets } from "./bullets";
import { Area, DateField, Entries, Field, List, Notes, SMALL, type BodyProps, type SetList } from "./fields";

export type Update = (fn: (r: Resume) => Resume) => void;

// Strips blank lines and items the list helpers keep while typing.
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
    volunteer: r.volunteer?.map((v) => ({ ...v, highlights: clean(v.highlights) })),
    interests: r.interests?.map((n) => ({ ...n, keywords: clean(n.keywords) })),
  };
}

type ListKey = "work" | "projects" | "skills" | "education" | "volunteer" | "awards" | "certificates" | "publications" | "languages" | "interests";

function useList<K extends ListKey>(update: Update, key: K): SetList<NonNullable<Resume[K]>[number]> {
  return useCallback(
    (fn) => update((r) => {
      const next = fn((r[key] ?? []) as never[]);
      return { ...r, [key]: next.length ? next : undefined };
    }),
    [update, key],
  );
}

const LABELS: Record<SectionKey, string> = { work: "experience", projects: "projects", skills: "skills", education: "education", volunteer: "volunteering", awards: "awards", certificates: "certifications", publications: "publications", languages: "languages", interests: "interests" };

const roleLabel = (w: Work) => [w.position, w.name].filter(Boolean).join(" @ ");

function WorkFields({ item: w, path, put, client }: BodyProps<Work> & { client?: boolean }) {
  return (
    <>
      <Field label={client ? "role (optional)" : "position"} value={w.position} path={`${path}.position`} onChange={(position) => put((x) => ({ ...x, position }))} />
      <Field label={client ? "client" : "company"} value={w.name} onChange={(name) => put((x) => ({ ...x, name }))} />
      <DateField label="start" value={w.startDate} path={`${path}.startDate`} onChange={(startDate) => put((x) => ({ ...x, startDate }))} />
      <DateField label="end (blank or present = current)" value={w.endDate} path={`${path}.endDate`} onChange={(endDate) => put((x) => ({ ...x, endDate }))} />
      {!client && <Field label="location" value={w.location} onChange={(location) => put((x) => ({ ...x, location }))} />}
      <Field label="url" value={w.url} path={`${path}.url`} check={checkUrl} wide={client} onChange={(url) => put((x) => ({ ...x, url }))} />
      <Area label="summary" value={w.summary} path={`${path}.summary`} onChange={(summary) => put((x) => ({ ...x, summary }))} rows={2} />
      <Bullets label="bullets" path={`${path}.highlights`} value={w.highlights} current={!w.endDate} onChange={(highlights) => put((x) => ({ ...x, highlights }))} />
    </>
  );
}

const EngagementBody = (p: BodyProps<Work>) => <WorkFields {...p} client />;

function WorkBody({ item: w, path, put }: BodyProps<Work>) {
  const setEngagements = useCallback<SetList<Work>>((fn) => put((x) => {
    const next = fn(x.engagements ?? []);
    return { ...x, engagements: next.length ? next : undefined };
  }), [put]);
  return (
    <>
      <WorkFields item={w} path={path} put={put} />
      <div className="space-y-2 sm:col-span-2">
        <Entries<Work> title="client engagements" noun="client engagement" heading="h4" path={`${path}.engagements`} items={w.engagements} setList={setEngagements} label={roleLabel} Body={EngagementBody} />
        {!!w.engagements?.length && (
          <Field label="heading above them (optional)" value={w.engagementsTitle} onChange={(engagementsTitle) => put((x) => ({ ...x, engagementsTitle }))} />
        )}
      </div>
    </>
  );
}

function ProfileBody({ item: p, path, put }: BodyProps<Profile>) {
  return (
    <>
      <Field label="network" value={p.network} onChange={(network) => put((x) => ({ ...x, network }))} />
      <Field label="url" value={p.url} path={`${path}.url`} check={checkUrl} onChange={(url) => put((x) => ({ ...x, url, username: url?.split("/").filter(Boolean).pop() }))} />
    </>
  );
}

function ProjectBody({ item: p, path, put }: BodyProps<Project>) {
  return (
    <>
      <Field label="name" value={p.name} onChange={(name) => put((x) => ({ ...x, name }))} />
      <Field label="url" value={p.url} path={`${path}.url`} check={checkUrl} onChange={(url) => put((x) => ({ ...x, url }))} />
      <DateField label="start (optional)" value={p.startDate} path={`${path}.startDate`} onChange={(startDate) => put((x) => ({ ...x, startDate }))} />
      <DateField label="end (optional)" value={p.endDate} path={`${path}.endDate`} onChange={(endDate) => put((x) => ({ ...x, endDate }))} />
      <List label="tech" value={p.keywords} path={`${path}.keywords`} onChange={(keywords) => put((x) => ({ ...x, keywords }))} />
      <Area label="description" value={p.description} path={`${path}.description`} onChange={(description) => put((x) => ({ ...x, description }))} rows={2} />
      <Bullets label="bullets" path={`${path}.highlights`} value={p.highlights} current onChange={(highlights) => put((x) => ({ ...x, highlights }))} />
    </>
  );
}

function SkillBody({ item: s, path, put }: BodyProps<Skill>) {
  return (
    <>
      <Field label="group" value={s.name} path={`${path}.name`} onChange={(name) => put((x) => ({ ...x, name }))} wide />
      <List label="skills" value={s.keywords} path={`${path}.keywords`} onChange={(keywords) => put((x) => ({ ...x, keywords }))} />
    </>
  );
}

function EducationBody({ item: e, path, put }: BodyProps<Education>) {
  return (
    <>
      <Field label="institution" value={e.institution} onChange={(institution) => put((x) => ({ ...x, institution }))} wide />
      <Field label="degree" value={e.studyType} onChange={(studyType) => put((x) => ({ ...x, studyType }))} />
      <Field label="area" value={e.area} onChange={(area) => put((x) => ({ ...x, area }))} />
      <DateField label="start" value={e.startDate} path={`${path}.startDate`} onChange={(startDate) => put((x) => ({ ...x, startDate }))} />
      <DateField label="end" value={e.endDate} path={`${path}.endDate`} onChange={(endDate) => put((x) => ({ ...x, endDate }))} />
      <Field label="gpa or grade" value={e.score} path={`${path}.score`} onChange={(score) => put((x) => ({ ...x, score }))} />
    </>
  );
}

function VolunteerBody({ item: v, path, put }: BodyProps<Volunteer>) {
  return (
    <>
      <Field label="role" value={v.position} onChange={(position) => put((x) => ({ ...x, position }))} />
      <Field label="organisation" value={v.organization} onChange={(organization) => put((x) => ({ ...x, organization }))} />
      <DateField label="start" value={v.startDate} path={`${path}.startDate`} onChange={(startDate) => put((x) => ({ ...x, startDate }))} />
      <DateField label="end (blank or present = current)" value={v.endDate} path={`${path}.endDate`} onChange={(endDate) => put((x) => ({ ...x, endDate }))} />
      <Field label="url" value={v.url} path={`${path}.url`} check={checkUrl} wide onChange={(url) => put((x) => ({ ...x, url }))} />
      <Area label="summary" value={v.summary} path={`${path}.summary`} onChange={(summary) => put((x) => ({ ...x, summary }))} rows={2} />
      <Bullets label="bullets" path={`${path}.highlights`} value={v.highlights} current={!v.endDate} onChange={(highlights) => put((x) => ({ ...x, highlights }))} />
    </>
  );
}

function AwardBody({ item: a, path, put }: BodyProps<Award>) {
  return (
    <>
      <Field label="title" value={a.title} onChange={(title) => put((x) => ({ ...x, title }))} />
      <Field label="awarded by" value={a.awarder} onChange={(awarder) => put((x) => ({ ...x, awarder }))} />
      <DateField label="date" value={a.date} path={`${path}.date`} onChange={(date) => put((x) => ({ ...x, date }))} />
      <Area label="summary" value={a.summary} onChange={(summary) => put((x) => ({ ...x, summary }))} rows={2} />
    </>
  );
}

function CertificateBody({ item: c, path, put }: BodyProps<Certificate>) {
  return (
    <>
      <Field label="name" value={c.name} onChange={(name) => put((x) => ({ ...x, name }))} />
      <Field label="issuer" value={c.issuer} onChange={(issuer) => put((x) => ({ ...x, issuer }))} />
      <DateField label="date" value={c.date} path={`${path}.date`} onChange={(date) => put((x) => ({ ...x, date }))} />
      <Field label="url" value={c.url} path={`${path}.url`} check={checkUrl} onChange={(url) => put((x) => ({ ...x, url }))} />
    </>
  );
}

function PublicationBody({ item: p, path, put }: BodyProps<Publication>) {
  return (
    <>
      <Field label="title" value={p.name} onChange={(name) => put((x) => ({ ...x, name }))} wide />
      <Field label="publisher or venue" value={p.publisher} onChange={(publisher) => put((x) => ({ ...x, publisher }))} />
      <DateField label="date" value={p.releaseDate} path={`${path}.releaseDate`} onChange={(releaseDate) => put((x) => ({ ...x, releaseDate }))} />
      <Field label="url" value={p.url} path={`${path}.url`} check={checkUrl} wide onChange={(url) => put((x) => ({ ...x, url }))} />
      <Area label="summary" value={p.summary} onChange={(summary) => put((x) => ({ ...x, summary }))} rows={2} />
    </>
  );
}

function LanguageBody({ item: l, put }: BodyProps<Language>) {
  return (
    <>
      <Field label="language" value={l.language} onChange={(language) => put((x) => ({ ...x, language }))} />
      <Field label="fluency" value={l.fluency} onChange={(fluency) => put((x) => ({ ...x, fluency }))} />
    </>
  );
}

function InterestBody({ item: n, put }: BodyProps<Interest>) {
  return (
    <>
      <Field label="interest" value={n.name} onChange={(name) => put((x) => ({ ...x, name }))} wide />
      <List label="details" value={n.keywords} onChange={(keywords) => put((x) => ({ ...x, keywords }))} />
    </>
  );
}

const BasicsFields = memo(function BasicsFields({ basics: b, emphasis, update }: { basics: Basics; emphasis?: string[]; update: Update }) {
  const setB = (patch: Partial<Basics>) => update((r) => ({ ...r, basics: { ...r.basics, ...patch } }));
  const setProfiles = useCallback<SetList<Profile>>((fn) => update((r) => {
    const next = fn(r.basics.profiles ?? []);
    return { ...r, basics: { ...r.basics, profiles: next.length ? next : undefined } };
  }), [update]);
  return (
    <>
      <section className="grid gap-2 sm:grid-cols-2" aria-label="contact and headline">
        <Field label="name" value={b.name} onChange={(name) => setB({ name })} />
        <Field label="headline" value={b.label} onChange={(label) => setB({ label })} />
        <Field label="email" type="email" value={b.email} path="basics.email" check={checkEmail} onChange={(email) => setB({ email })} />
        <Field label="phone" type="tel" value={b.phone} path="basics.phone" check={checkPhone} onChange={(phone) => setB({ phone })} />
        <Field label="website" value={b.url} path="basics.url" check={checkUrl} onChange={(url) => setB({ url })} />
        <Field label="location (city, region or country)" value={b.location?.address ?? b.location?.city} path="basics.location" onChange={(address) => setB({ location: address ? { ...b.location, address } : undefined })} />
        <Area label="summary" value={b.summary} path="basics.summary" onChange={(summary) => setB({ summary })} />
        <List
          label="bold keywords, bolded everywhere they appear"
          value={emphasis}
          onChange={(next) => update((r) => ({ ...r, meta: { ...r.meta, offerready: { ...r.meta?.offerready, emphasis: next } } }))}
        />
      </section>
      <Entries<Profile> title="profiles" noun="profile" path="basics.profiles" items={b.profiles} setList={setProfiles} label={profileLabel} Body={ProfileBody} />
    </>
  );
});

const profileLabel = (p: Profile) => p.url ?? p.network ?? "";

// The order sections print in. The form itself keeps a fixed order so fields do not jump around.
const SectionOrder = memo(function SectionOrder({ used, update }: { /** Sections that have entries, in print order, space separated. */ used: string; update: Update }) {
  const shown = used.split(" ").filter(Boolean) as SectionKey[];
  if (shown.length < 2) return null;
  const move = (key: SectionKey, d: number) => update((r) => {
    const all = sectionOrder(r);
    const present = all.filter((k) => r[k]?.length);
    const swap = present[present.indexOf(key) + d];
    if (!swap) return r;
    const next = [...all];
    const [i, j] = [next.indexOf(key), next.indexOf(swap)];
    [next[i], next[j]] = [next[j], next[i]];
    return { ...r, meta: { ...r.meta, offerready: { ...r.meta?.offerready, sectionOrder: next } } };
  });
  return (
    <section>
      <h3 className="font-bold">section order</h3>
      <p className="text-xs text-muted">The order sections appear in the exported file.</p>
      <ol className="mt-1 flex flex-wrap gap-2">
        {shown.map((key, i) => (
          <li key={key} className="flex items-center gap-1 border border-line px-2 py-1">
            <span>{i + 1}. {LABELS[key]}</span>
            <button type="button" className={SMALL} disabled={i === 0} onClick={() => move(key, -1)} aria-label={`move ${LABELS[key]} earlier`}>←</button>
            <button type="button" className={SMALL} disabled={i === shown.length - 1} onClick={() => move(key, 1)} aria-label={`move ${LABELS[key]} later`}>→</button>
          </li>
        ))}
      </ol>
      <Notes path="meta.offerready.sectionOrder" />
    </section>
  );
});

export function ResumeForm({ resume, update }: { resume: Resume; update: Update }) {
  return (
    <div className="space-y-6">
      <BasicsFields basics={resume.basics} emphasis={resume.meta?.offerready?.emphasis} update={update} />
      <SectionOrder used={sectionOrder(resume).filter((k) => resume[k]?.length).join(" ")} update={update} />
      <Entries<Work> title="experience" noun="role" path="work" items={resume.work} setList={useList(update, "work")} label={roleLabel} Body={WorkBody} />
      <Entries<Project> title="projects" noun="project" path="projects" items={resume.projects} setList={useList(update, "projects")} label={projectLabel} Body={ProjectBody} />
      <Entries<Skill> title="skills" noun="skill group" path="skills" items={resume.skills} setList={useList(update, "skills")} label={skillLabel} Body={SkillBody} />
      <Entries<Education> title="education" noun="education entry" path="education" items={resume.education} setList={useList(update, "education")} label={educationLabel} Body={EducationBody} />
      <Entries<Volunteer> title="volunteering" noun="volunteer role" path="volunteer" items={resume.volunteer} setList={useList(update, "volunteer")} label={volunteerLabel} Body={VolunteerBody} />
      <Entries<Award> title="awards" noun="award" path="awards" items={resume.awards} setList={useList(update, "awards")} label={awardLabel} Body={AwardBody} />
      <Entries<Certificate> title="certifications" noun="certification" path="certificates" items={resume.certificates} setList={useList(update, "certificates")} label={certificateLabel} Body={CertificateBody} />
      <Entries<Publication> title="publications" noun="publication" path="publications" items={resume.publications} setList={useList(update, "publications")} label={publicationLabel} Body={PublicationBody} />
      <Entries<Language> title="languages" noun="language" path="languages" items={resume.languages} setList={useList(update, "languages")} label={languageLabel} Body={LanguageBody} />
      <Entries<Interest> title="interests" noun="interest" path="interests" items={resume.interests} setList={useList(update, "interests")} label={interestLabel} Body={InterestBody} />
    </div>
  );
}

const projectLabel = (p: Project) => p.name ?? "";
const skillLabel = (s: Skill) => s.name ?? s.keywords?.slice(0, 3).join(", ") ?? "";
const educationLabel = (e: Education) => e.institution ?? "";
const volunteerLabel = (v: Volunteer) => [v.position, v.organization].filter(Boolean).join(" @ ");
const awardLabel = (a: Award) => a.title ?? "";
const certificateLabel = (c: Certificate) => c.name ?? "";
const publicationLabel = (p: Publication) => p.name ?? "";
const languageLabel = (l: Language) => [l.language, l.fluency].filter(Boolean).join(", ");
const interestLabel = (n: Interest) => n.name ?? "";
