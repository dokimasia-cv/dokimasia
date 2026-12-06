/**
 * @file src/components/features/editor/form.tsx
 * @desc The resume form: basics, work, projects, skills, education and the other sections, built
 *       from the field building blocks.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { memo, useCallback } from "react";
import { Button, HINT, LABEL, Panel } from "@/components/ui";
import { checkEmail, checkPhone, checkUrl } from "@/lib/edit/validate";
import {
  type Award,
  type Basics,
  type Certificate,
  type Education,
  type Interest,
  type Language,
  type Profile,
  type Project,
  type Publication,
  type Resume,
  SECTIONS,
  type SectionKey,
  type Skill,
  type Volunteer,
  type Work,
} from "@/lib/resume/types";
import { sectionOrder } from "@/lib/resume/validate";
import { plural } from "@/lib/utils/text";
import { Bullets } from "./bullets";
import {
  Area,
  type BodyProps,
  DateField,
  Entries,
  IconButton,
  List,
  Notes,
  type SetList,
  Text,
} from "./fields";
import { focusSoon } from "./jump";
import type { Update } from "./use-history";

/**
 * Strip blank lines and items that the list helpers keep while typing, before the resume is saved
 * or exported.
 * @param r - the resume as typed
 * @returns the cleaned resume
 */
export const tidy = (r: Resume): Resume => {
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
    projects: r.projects?.map((p) => ({
      ...p,
      highlights: clean(p.highlights),
      keywords: clean(p.keywords),
    })),
    skills: r.skills?.map((s) => ({ ...s, keywords: clean(s.keywords) })),
    volunteer: r.volunteer?.map((v) => ({ ...v, highlights: clean(v.highlights) })),
    interests: r.interests?.map((n) => ({ ...n, keywords: clean(n.keywords) })),
  };
};

/**
 * Build a stable setter for one top-level list. An emptied list is stored as undefined.
 * @param update - the form's resume updater
 * @param key - the section to edit
 * @returns a function that applies a list change as one edit
 */
const useList = <K extends SectionKey>(
  update: Update,
  key: K,
): SetList<NonNullable<Resume[K]>[number]> => {
  return useCallback(
    (fn, step) =>
      update((r) => {
        const next = fn((r[key] ?? []) as never[]);
        return { ...r, [key]: next.length ? next : undefined };
      }, step),
    [update, key],
  );
};

const LABELS: Record<SectionKey, string> = {
  work: "experience",
  projects: "projects",
  skills: "skills",
  education: "education",
  volunteer: "volunteering",
  awards: "awards",
  certificates: "certifications",
  publications: "publications",
  languages: "languages",
  interests: "interests",
};
// Always in the form. The rest appear once they have an entry, and are offered under "more sections" until then.
const CORE: readonly SectionKey[] = ["work", "projects", "skills", "education"];

/**
 * Format a date range for an entry's sub line.
 * @param start - start date
 * @param end - end date
 * @param open - whether a missing end means present
 * @returns "start to end", or an empty string when both are missing
 */
const span = (start?: string, end?: string, open = false) =>
  start || end ? `${start ?? "?"} to ${end ?? (open ? "present" : "?")}` : "";
/**
 * Format a count with its noun, or nothing when the count is zero.
 * @param n - the count
 * @param one - singular noun
 * @param many - plural noun
 * @returns text such as "3 bullets", or an empty string
 */
const count = (n: number | undefined, one: string, many = `${one}s`) =>
  n ? plural(n, one, many) : "";
/**
 * Join the parts that are present with a middle dot.
 * @param parts - pieces of text, some possibly missing
 * @returns the joined text
 */
const join = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(" · ");

/**
 * Label a work entry as "position @ company".
 * @param w - the work entry
 * @returns the label
 */
const roleLabel = (w: Work) => [w.position, w.name].filter(Boolean).join(" @ ");
/**
 * Summarise a work entry as its dates, bullet count and client count.
 * @param w - the work entry
 * @returns the sub line
 */
const roleSub = (w: Work) =>
  join(
    span(w.startDate, w.endDate, true),
    count(w.highlights?.length, "bullet"),
    count(w.engagements?.length, "client"),
  );

/**
 * Renders the fields shared by a job and a client engagement under it.
 * @param props - the entry, path, updater, accessible name and whether it is a client engagement
 */
const WorkFields = ({
  item: w,
  path,
  put,
  what,
  client,
}: BodyProps<Work> & { client?: boolean }) => {
  return (
    <>
      <Text
        label={client ? "role (optional)" : "position"}
        value={w.position}
        path={`${path}.position`}
        onChange={(position) => put((x) => ({ ...x, position }))}
      />
      <Text
        label={client ? "client" : "company"}
        value={w.name}
        path={`${path}.name`}
        onChange={(name) => put((x) => ({ ...x, name }))}
      />
      <DateField
        label="start"
        value={w.startDate}
        path={`${path}.startDate`}
        onChange={(startDate) => put((x) => ({ ...x, startDate }))}
      />
      <DateField
        label="end (blank if current)"
        open
        value={w.endDate}
        path={`${path}.endDate`}
        onChange={(endDate) => put((x) => ({ ...x, endDate }))}
      />
      {!client && (
        <Text
          label="location"
          value={w.location}
          path={`${path}.location`}
          onChange={(location) => put((x) => ({ ...x, location }))}
        />
      )}
      <Text
        label="link"
        type="url"
        value={w.url}
        path={`${path}.url`}
        check={checkUrl}
        wide={client}
        onChange={(url) => put((x) => ({ ...x, url }))}
      />
      <Area
        label="summary (optional)"
        value={w.summary}
        path={`${path}.summary`}
        onChange={(summary) => put((x) => ({ ...x, summary }))}
        rows={2}
      />
      <Bullets
        label="bullets"
        what={what}
        path={`${path}.highlights`}
        value={w.highlights}
        current={!w.endDate}
        onChange={(highlights, step) => put((x) => ({ ...x, highlights }), step)}
      />
    </>
  );
};

/**
 * Renders the body of a client engagement, which is a job's fields marked as a client.
 * @param p - the body props
 */
const EngagementBody = (p: BodyProps<Work>) => <WorkFields {...p} client />;

/**
 * Renders the body of a job entry: its fields plus the list of client engagements.
 * @param props - the entry, path, updater and accessible name
 */
const WorkBody = ({ item: w, path, put, what }: BodyProps<Work>) => {
  const setEngagements = useCallback<SetList<Work>>(
    (fn, step) =>
      put((x) => {
        const next = fn(x.engagements ?? []);
        return { ...x, engagements: next.length ? next : undefined };
      }, step),
    [put],
  );
  return (
    <>
      <WorkFields item={w} path={path} put={put} what={what} />
      <Entries<Work>
        title="client engagements, for agency or contract work"
        noun="client"
        nested
        path={`${path}.engagements`}
        items={w.engagements}
        setList={setEngagements}
        label={roleLabel}
        sub={roleSub}
        Body={EngagementBody}
      />
      {!!w.engagements?.length && (
        <Text
          wide
          label="heading above the clients (optional)"
          value={w.engagementsTitle}
          path={`${path}.engagementsTitle`}
          onChange={(engagementsTitle) => put((x) => ({ ...x, engagementsTitle }))}
        />
      )}
    </>
  );
};

/**
 * Renders the body of a profile entry (network and link).
 * @param props - the entry, path and updater
 */
const ProfileBody = ({ item: p, path, put }: BodyProps<Profile>) => {
  return (
    <>
      <Text
        label="network"
        value={p.network}
        path={`${path}.network`}
        placeholder="GitHub"
        onChange={(network) => put((x) => ({ ...x, network }))}
      />
      <Text
        label="link"
        type="url"
        value={p.url}
        path={`${path}.url`}
        check={checkUrl}
        onChange={(url) =>
          put((x) => ({ ...x, url, username: url?.split("/").filter(Boolean).pop() }))
        }
      />
    </>
  );
};

/**
 * Renders the body of a project entry.
 * @param props - the entry, path, updater and accessible name
 */
const ProjectBody = ({ item: p, path, put, what }: BodyProps<Project>) => {
  return (
    <>
      <Text
        label="name"
        value={p.name}
        path={`${path}.name`}
        onChange={(name) => put((x) => ({ ...x, name }))}
      />
      <Text
        label="link"
        type="url"
        value={p.url}
        path={`${path}.url`}
        check={checkUrl}
        onChange={(url) => put((x) => ({ ...x, url }))}
      />
      <DateField
        label="start (optional)"
        value={p.startDate}
        path={`${path}.startDate`}
        onChange={(startDate) => put((x) => ({ ...x, startDate }))}
      />
      <DateField
        label="end (optional)"
        value={p.endDate}
        path={`${path}.endDate`}
        onChange={(endDate) => put((x) => ({ ...x, endDate }))}
      />
      <List
        label="tech"
        value={p.keywords}
        path={`${path}.keywords`}
        onChange={(keywords) => put((x) => ({ ...x, keywords }))}
      />
      <Area
        label="description"
        value={p.description}
        path={`${path}.description`}
        onChange={(description) => put((x) => ({ ...x, description }))}
        rows={2}
      />
      <Bullets
        label="bullets"
        what={what}
        path={`${path}.highlights`}
        value={p.highlights}
        current
        onChange={(highlights, step) => put((x) => ({ ...x, highlights }), step)}
      />
    </>
  );
};

/**
 * Renders the body of a skill group entry.
 * @param props - the entry, path and updater
 */
const SkillBody = ({ item: s, path, put }: BodyProps<Skill>) => {
  return (
    <>
      <Text
        label="group"
        value={s.name}
        path={`${path}.name`}
        placeholder="Languages"
        onChange={(name) => put((x) => ({ ...x, name }))}
        wide
      />
      <List
        label="skills"
        value={s.keywords}
        path={`${path}.keywords`}
        onChange={(keywords) => put((x) => ({ ...x, keywords }))}
      />
    </>
  );
};

/**
 * Renders the body of an education entry.
 * @param props - the entry, path and updater
 */
const EducationBody = ({ item: e, path, put }: BodyProps<Education>) => {
  return (
    <>
      <Text
        label="institution"
        value={e.institution}
        path={`${path}.institution`}
        onChange={(institution) => put((x) => ({ ...x, institution }))}
        wide
      />
      <Text
        label="degree"
        value={e.studyType}
        path={`${path}.studyType`}
        placeholder="BS"
        onChange={(studyType) => put((x) => ({ ...x, studyType }))}
      />
      <Text
        label="area"
        value={e.area}
        path={`${path}.area`}
        onChange={(area) => put((x) => ({ ...x, area }))}
      />
      <DateField
        label="start"
        value={e.startDate}
        path={`${path}.startDate`}
        onChange={(startDate) => put((x) => ({ ...x, startDate }))}
      />
      <DateField
        label="end"
        value={e.endDate}
        path={`${path}.endDate`}
        onChange={(endDate) => put((x) => ({ ...x, endDate }))}
      />
      <Text
        label="gpa or grade (optional)"
        value={e.score}
        path={`${path}.score`}
        onChange={(score) => put((x) => ({ ...x, score }))}
      />
    </>
  );
};

/**
 * Renders the body of a volunteer entry.
 * @param props - the entry, path, updater and accessible name
 */
const VolunteerBody = ({ item: v, path, put, what }: BodyProps<Volunteer>) => {
  return (
    <>
      <Text
        label="role"
        value={v.position}
        path={`${path}.position`}
        onChange={(position) => put((x) => ({ ...x, position }))}
      />
      <Text
        label="organisation"
        value={v.organization}
        path={`${path}.organization`}
        onChange={(organization) => put((x) => ({ ...x, organization }))}
      />
      <DateField
        label="start"
        value={v.startDate}
        path={`${path}.startDate`}
        onChange={(startDate) => put((x) => ({ ...x, startDate }))}
      />
      <DateField
        label="end (blank if current)"
        open
        value={v.endDate}
        path={`${path}.endDate`}
        onChange={(endDate) => put((x) => ({ ...x, endDate }))}
      />
      <Text
        label="link"
        type="url"
        value={v.url}
        path={`${path}.url`}
        check={checkUrl}
        wide
        onChange={(url) => put((x) => ({ ...x, url }))}
      />
      <Area
        label="summary (optional)"
        value={v.summary}
        path={`${path}.summary`}
        onChange={(summary) => put((x) => ({ ...x, summary }))}
        rows={2}
      />
      <Bullets
        label="bullets"
        what={what}
        path={`${path}.highlights`}
        value={v.highlights}
        current={!v.endDate}
        onChange={(highlights, step) => put((x) => ({ ...x, highlights }), step)}
      />
    </>
  );
};

/**
 * Renders the body of an award entry.
 * @param props - the entry, path and updater
 */
const AwardBody = ({ item: a, path, put }: BodyProps<Award>) => {
  return (
    <>
      <Text
        label="title"
        value={a.title}
        path={`${path}.title`}
        onChange={(title) => put((x) => ({ ...x, title }))}
      />
      <Text
        label="awarded by"
        value={a.awarder}
        path={`${path}.awarder`}
        onChange={(awarder) => put((x) => ({ ...x, awarder }))}
      />
      <DateField
        label="date"
        value={a.date}
        path={`${path}.date`}
        onChange={(date) => put((x) => ({ ...x, date }))}
      />
      <Area
        label="summary (optional)"
        value={a.summary}
        path={`${path}.summary`}
        onChange={(summary) => put((x) => ({ ...x, summary }))}
        rows={2}
      />
    </>
  );
};

/**
 * Renders the body of a certificate entry.
 * @param props - the entry, path and updater
 */
const CertificateBody = ({ item: c, path, put }: BodyProps<Certificate>) => {
  return (
    <>
      <Text
        label="name"
        value={c.name}
        path={`${path}.name`}
        onChange={(name) => put((x) => ({ ...x, name }))}
      />
      <Text
        label="issuer"
        value={c.issuer}
        path={`${path}.issuer`}
        onChange={(issuer) => put((x) => ({ ...x, issuer }))}
      />
      <DateField
        label="date"
        value={c.date}
        path={`${path}.date`}
        onChange={(date) => put((x) => ({ ...x, date }))}
      />
      <Text
        label="link"
        type="url"
        value={c.url}
        path={`${path}.url`}
        check={checkUrl}
        onChange={(url) => put((x) => ({ ...x, url }))}
      />
    </>
  );
};

/**
 * Renders the body of a publication entry.
 * @param props - the entry, path and updater
 */
const PublicationBody = ({ item: p, path, put }: BodyProps<Publication>) => {
  return (
    <>
      <Text
        label="title"
        value={p.name}
        path={`${path}.name`}
        onChange={(name) => put((x) => ({ ...x, name }))}
        wide
      />
      <Text
        label="publisher or venue"
        value={p.publisher}
        path={`${path}.publisher`}
        onChange={(publisher) => put((x) => ({ ...x, publisher }))}
      />
      <DateField
        label="date"
        value={p.releaseDate}
        path={`${path}.releaseDate`}
        onChange={(releaseDate) => put((x) => ({ ...x, releaseDate }))}
      />
      <Text
        label="link"
        type="url"
        value={p.url}
        path={`${path}.url`}
        check={checkUrl}
        wide
        onChange={(url) => put((x) => ({ ...x, url }))}
      />
      <Area
        label="summary (optional)"
        value={p.summary}
        path={`${path}.summary`}
        onChange={(summary) => put((x) => ({ ...x, summary }))}
        rows={2}
      />
    </>
  );
};

/**
 * Renders the body of a spoken language entry.
 * @param props - the entry, path and updater
 */
const LanguageBody = ({ item: l, path, put }: BodyProps<Language>) => {
  return (
    <>
      <Text
        label="language"
        value={l.language}
        path={`${path}.language`}
        onChange={(language) => put((x) => ({ ...x, language }))}
      />
      <Text
        label="fluency"
        value={l.fluency}
        path={`${path}.fluency`}
        placeholder="Native, fluent, B2"
        onChange={(fluency) => put((x) => ({ ...x, fluency }))}
      />
    </>
  );
};

/**
 * Renders the body of an interest entry.
 * @param props - the entry, path and updater
 */
const InterestBody = ({ item: n, path, put }: BodyProps<Interest>) => {
  return (
    <>
      <Text
        label="interest"
        value={n.name}
        path={`${path}.name`}
        onChange={(name) => put((x) => ({ ...x, name }))}
        wide
      />
      <List
        label="details"
        value={n.keywords}
        path={`${path}.keywords`}
        onChange={(keywords) => put((x) => ({ ...x, keywords }))}
      />
    </>
  );
};

/**
 * Label a profile by its network, falling back to its link.
 * @param p - the profile
 * @returns the label
 */
const profileLabel = (p: Profile) => p.network ?? p.url ?? "";
/**
 * Show a profile's link as the sub line when the network is the label.
 * @param p - the profile
 * @returns the link, or an empty string
 */
const profileSub = (p: Profile) => (p.network ? (p.url ?? "") : "");

/**
 * Renders the basics panel: name, contact details, location, summary and profiles. Memoised so
 * typing elsewhere does not redraw it.
 * @param props - the basics, fields to emphasise and the updater
 */
const BasicsFields = memo(
  ({ basics: b, emphasis, update }: { basics: Basics; emphasis?: string[]; update: Update }) => {
    const setB = (patch: Partial<Basics>) =>
      update((r) => ({ ...r, basics: { ...r.basics, ...patch } }));
    const setProfiles = useCallback<SetList<Profile>>(
      (fn, step) =>
        update((r) => {
          const next = fn(r.basics.profiles ?? []);
          return { ...r, basics: { ...r.basics, profiles: next.length ? next : undefined } };
        }, step),
      [update],
    );
    return (
      <>
        <Panel title="contact">
          <div className="grid gap-x-g3 gap-y-g3 sm:grid-cols-2" data-path="basics">
            <Text
              label="name"
              autoComplete="name"
              value={b.name}
              path="basics.name"
              onChange={(name) => setB({ name })}
            />
            <Text
              label="headline"
              value={b.label}
              path="basics.label"
              placeholder="Backend Engineer"
              onChange={(label) => setB({ label })}
            />
            <Text
              label="email"
              type="email"
              autoComplete="email"
              value={b.email}
              path="basics.email"
              check={checkEmail}
              onChange={(email) => setB({ email })}
            />
            <Text
              label="phone"
              type="tel"
              autoComplete="tel"
              value={b.phone}
              path="basics.phone"
              check={checkPhone}
              onChange={(phone) => setB({ phone })}
            />
            <Text
              label="website"
              type="url"
              autoComplete="url"
              value={b.url}
              path="basics.url"
              check={checkUrl}
              onChange={(url) => setB({ url })}
            />
            <Text
              label="location"
              value={b.location?.address ?? b.location?.city}
              path="basics.location"
              placeholder="City, region or country"
              onChange={(address) =>
                setB({ location: address ? { ...b.location, address } : undefined })
              }
            />
            <Area
              label="summary (optional)"
              value={b.summary}
              path="basics.summary"
              onChange={(summary) => setB({ summary })}
            />
            <List
              label="bold keywords, bolded wherever they appear"
              value={emphasis}
              path="meta.dokimasia.emphasis"
              onChange={(next) =>
                update((r) => ({
                  ...r,
                  meta: { ...r.meta, dokimasia: { ...r.meta?.dokimasia, emphasis: next } },
                }))
              }
            />
          </div>
        </Panel>
        <Entries<Profile>
          title="profiles"
          noun="profile"
          path="basics.profiles"
          items={b.profiles}
          setList={setProfiles}
          label={profileLabel}
          sub={profileSub}
          Body={ProfileBody}
        />
      </>
    );
  },
);

/**
 * Renders the control for the order sections print in. The form itself keeps a fixed order so
 * fields do not jump around.
 * @param props - the used sections in print order, space separated, and the updater
 */
const SectionOrder = memo(
  ({
    used,
    update,
  }: {
    /** Sections that have entries, in print order, space separated. */ used: string;
    update: Update;
  }) => {
    const shown = used.split(" ").filter(Boolean) as SectionKey[];
    if (shown.length < 2) return null;
    const move = (key: SectionKey, d: number) => {
      update((r) => {
        const all = sectionOrder(r);
        const present = all.filter((k) => r[k]?.length);
        const swap = present[present.indexOf(key) + d];
        if (!swap) return r;
        const next = [...all];
        const [i, j] = [next.indexOf(key), next.indexOf(swap)];
        [next[i], next[j]] = [next[j], next[i]];
        return {
          ...r,
          meta: { ...r.meta, dokimasia: { ...r.meta?.dokimasia, sectionOrder: next } },
        };
      }, true);
      focusSoon([`[data-order="${key}"] [data-act="${d < 0 ? "up" : "down"}"]`]);
    };
    return (
      <Panel title="section order">
        <div data-path="meta.dokimasia.sectionOrder" className="space-y-g2">
          <p className={HINT}>The order sections print in. The form above keeps its own order.</p>
          <Notes path="meta.dokimasia.sectionOrder" />
          <ol className="flex flex-wrap gap-g2">
            {shown.map((key, i) => (
              <li key={key} data-order={key} className="flex items-center border border-line pl-g2">
                <span className="mr-g1">
                  <span className="text-muted tabular-nums">{i + 1}</span> {LABELS[key]}
                </span>
                <IconButton
                  act="up"
                  label={`move ${LABELS[key]} earlier`}
                  off={i === 0}
                  onClick={() => move(key, -1)}
                >
                  ←
                </IconButton>
                <IconButton
                  act="down"
                  label={`move ${LABELS[key]} later`}
                  off={i === shown.length - 1}
                  onClick={() => move(key, 1)}
                >
                  →
                </IconButton>
              </li>
            ))}
          </ol>
        </div>
      </Panel>
    );
  },
);

/**
 * Renders sections with no entries yet as one row of add buttons, so six empty panels do not pad
 * the form.
 * @param props - the unused section keys, space separated, and the updater
 */
const MoreSections = memo(
  ({ unused, update }: { /** Space separated. */ unused: string; update: Update }) => {
    const keys = unused.split(" ").filter(Boolean) as SectionKey[];
    if (!keys.length) return null;
    return (
      <Panel title="more sections">
        <p className={LABEL}>Add one only if it earns the space.</p>
        <div className="mt-g2 flex flex-wrap gap-g2">
          {keys.map((key) => (
            <Button
              key={key}
              data-add={key}
              onClick={() => {
                update((r) => ({ ...r, [key]: [{}] }), true);
                focusSoon([`[data-path="${key}[0]"] [role="group"] :is(input, textarea)`]);
              }}
            >
              + {LABELS[key]}
            </Button>
          ))}
        </div>
      </Panel>
    );
  },
);

const SECTION_PROPS = {
  work: { noun: "role", label: roleLabel, sub: roleSub, Body: WorkBody },
  projects: {
    noun: "project",
    label: (p: Project) => p.name ?? "",
    sub: (p: Project) =>
      join(p.keywords?.slice(0, 4).join(", "), count(p.highlights?.length, "bullet")),
    Body: ProjectBody,
  },
  skills: {
    noun: "skill group",
    label: (s: Skill) => s.name ?? s.keywords?.slice(0, 3).join(", ") ?? "",
    sub: (s: Skill) => (s.name ? (s.keywords?.join(", ") ?? "") : ""),
    Body: SkillBody,
  },
  education: {
    noun: "education entry",
    label: (e: Education) => e.institution ?? "",
    sub: (e: Education) =>
      join([e.studyType, e.area].filter(Boolean).join(" "), span(e.startDate, e.endDate)),
    Body: EducationBody,
  },
  volunteer: {
    noun: "volunteer role",
    label: (v: Volunteer) => [v.position, v.organization].filter(Boolean).join(" @ "),
    sub: (v: Volunteer) =>
      join(span(v.startDate, v.endDate, true), count(v.highlights?.length, "bullet")),
    Body: VolunteerBody,
  },
  awards: {
    noun: "award",
    label: (a: Award) => a.title ?? "",
    sub: (a: Award) => join(a.awarder, a.date),
    Body: AwardBody,
  },
  certificates: {
    noun: "certification",
    label: (c: Certificate) => c.name ?? "",
    sub: (c: Certificate) => join(c.issuer, c.date),
    Body: CertificateBody,
  },
  publications: {
    noun: "publication",
    label: (p: Publication) => p.name ?? "",
    sub: (p: Publication) => join(p.publisher, p.releaseDate),
    Body: PublicationBody,
  },
  languages: {
    noun: "language",
    label: (l: Language) => l.language ?? "",
    sub: (l: Language) => l.fluency ?? "",
    Body: LanguageBody,
  },
  interests: {
    noun: "interest",
    label: (n: Interest) => n.name ?? "",
    sub: (n: Interest) => n.keywords?.join(", ") ?? "",
    Body: InterestBody,
  },
} as const;

/**
 * Renders the panel for one list section, picking the right body component for its key.
 * @param props - the section key, the resume and the updater
 */
const Section = <K extends SectionKey>({
  id,
  resume,
  update,
}: {
  id: K;
  resume: Resume;
  update: Update;
}) => {
  type Item = NonNullable<Resume[K]>[number];
  const p = SECTION_PROPS[id] as unknown as {
    noun: string;
    label: (x: Item) => string;
    sub: (x: Item) => string;
    Body: React.ComponentType<BodyProps<Item>>;
  };
  return (
    <Entries<Item>
      title={LABELS[id]}
      noun={p.noun}
      path={id}
      items={resume[id] as Item[] | undefined}
      setList={useList(update, id)}
      label={p.label}
      sub={p.sub}
      Body={p.Body}
    />
  );
};

/**
 * Renders the whole form: basics, the core sections, any other section that has entries, and the
 * print order controls.
 * @param props - the resume and the updater
 */
export const ResumeForm = ({ resume, update }: { resume: Resume; update: Update }) => {
  const has = (k: SectionKey) => !!resume[k]?.length;
  const shown = SECTIONS.filter((k) => CORE.includes(k) || has(k));
  return (
    <div className="min-w-0 space-y-g5">
      <BasicsFields
        basics={resume.basics}
        emphasis={resume.meta?.dokimasia?.emphasis}
        update={update}
      />
      {[...CORE, ...shown.filter((k) => !CORE.includes(k))].map((k) => (
        <Section key={k} id={k} resume={resume} update={update} />
      ))}
      <MoreSections unused={SECTIONS.filter((k) => !shown.includes(k)).join(" ")} update={update} />
      <SectionOrder used={sectionOrder(resume).filter(has).join(" ")} update={update} />
    </div>
  );
};
