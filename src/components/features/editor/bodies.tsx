/**
 * @file src/components/features/editor/bodies.tsx
 * @desc The body of each kind of resume entry, and how each section names and summarises its entries.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { useCallback } from "react";
import { checkUrl } from "@/lib/edit/validate";
import type {
  Award,
  Certificate,
  Education,
  Interest,
  Language,
  Project,
  Publication,
  SectionKey,
  Skill,
  Volunteer,
  Work,
} from "@/lib/resume/types";
import { plural } from "@/lib/utils/text";
import { Bullets } from "./bullets";
import { Entries } from "./entries";
import { Area, type BodyProps, bind, DateField, List, type SetList, Text } from "./fields";

export const LABELS: Record<SectionKey, string> = {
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
  const f = bind(w, path, put);
  return (
    <>
      <Text {...f("position")} label={client ? "role (optional)" : "position"} />
      <Text {...f("name")} label={client ? "client" : "company"} />
      <DateField {...f("startDate")} label="start" />
      <DateField {...f("endDate")} label="end (blank if current)" open />
      {!client && <Text {...f("location")} label="location" />}
      <Text {...f("url")} label="link" type="url" check={checkUrl} wide={client} />
      <Area {...f("summary")} label="summary (optional)" rows={2} />
      <Bullets {...f("highlights")} label="bullets" what={what} current={!w.endDate} />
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
  const f = bind(w, path, put);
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
        <Text {...f("engagementsTitle")} wide label="heading above the clients (optional)" />
      )}
    </>
  );
};

/**
 * Renders the body of a project entry.
 * @param props - the entry, path, updater and accessible name
 */
const ProjectBody = ({ item: p, path, put, what }: BodyProps<Project>) => {
  const f = bind(p, path, put);
  return (
    <>
      <Text {...f("name")} label="name" />
      <Text {...f("url")} label="link" type="url" check={checkUrl} />
      <DateField {...f("startDate")} label="start (optional)" />
      <DateField {...f("endDate")} label="end (optional)" />
      <List {...f("keywords")} label="tech" />
      <Area {...f("description")} label="description" rows={2} />
      <Bullets {...f("highlights")} label="bullets" what={what} current />
    </>
  );
};

/**
 * Renders the body of a skill group entry.
 * @param props - the entry, path and updater
 */
const SkillBody = ({ item: s, path, put }: BodyProps<Skill>) => {
  const f = bind(s, path, put);
  return (
    <>
      <Text {...f("name")} label="group" placeholder="Languages" wide />
      <List {...f("keywords")} label="skills" />
    </>
  );
};

/**
 * Renders the body of an education entry.
 * @param props - the entry, path and updater
 */
const EducationBody = ({ item: e, path, put }: BodyProps<Education>) => {
  const f = bind(e, path, put);
  return (
    <>
      <Text {...f("institution")} label="institution" wide />
      <Text {...f("studyType")} label="degree" placeholder="BS" />
      <Text {...f("area")} label="area" />
      <DateField {...f("startDate")} label="start" />
      <DateField {...f("endDate")} label="end" />
      <Text {...f("score")} label="gpa or grade (optional)" />
    </>
  );
};

/**
 * Renders the body of a volunteer entry.
 * @param props - the entry, path, updater and accessible name
 */
const VolunteerBody = ({ item: v, path, put, what }: BodyProps<Volunteer>) => {
  const f = bind(v, path, put);
  return (
    <>
      <Text {...f("position")} label="role" />
      <Text {...f("organization")} label="organisation" />
      <DateField {...f("startDate")} label="start" />
      <DateField {...f("endDate")} label="end (blank if current)" open />
      <Text {...f("url")} label="link" type="url" check={checkUrl} wide />
      <Area {...f("summary")} label="summary (optional)" rows={2} />
      <Bullets {...f("highlights")} label="bullets" what={what} current={!v.endDate} />
    </>
  );
};

/**
 * Renders the body of an award entry.
 * @param props - the entry, path and updater
 */
const AwardBody = ({ item: a, path, put }: BodyProps<Award>) => {
  const f = bind(a, path, put);
  return (
    <>
      <Text {...f("title")} label="title" />
      <Text {...f("awarder")} label="awarded by" />
      <DateField {...f("date")} label="date" />
      <Area {...f("summary")} label="summary (optional)" rows={2} />
    </>
  );
};

/**
 * Renders the body of a certificate entry.
 * @param props - the entry, path and updater
 */
const CertificateBody = ({ item: c, path, put }: BodyProps<Certificate>) => {
  const f = bind(c, path, put);
  return (
    <>
      <Text {...f("name")} label="name" />
      <Text {...f("issuer")} label="issuer" />
      <DateField {...f("date")} label="date" />
      <Text {...f("url")} label="link" type="url" check={checkUrl} />
    </>
  );
};

/**
 * Renders the body of a publication entry.
 * @param props - the entry, path and updater
 */
const PublicationBody = ({ item: p, path, put }: BodyProps<Publication>) => {
  const f = bind(p, path, put);
  return (
    <>
      <Text {...f("name")} label="title" wide />
      <Text {...f("publisher")} label="publisher or venue" />
      <DateField {...f("releaseDate")} label="date" />
      <Text {...f("url")} label="link" type="url" check={checkUrl} wide />
      <Area {...f("summary")} label="summary (optional)" rows={2} />
    </>
  );
};

/**
 * Renders the body of a spoken language entry.
 * @param props - the entry, path and updater
 */
const LanguageBody = ({ item: l, path, put }: BodyProps<Language>) => {
  const f = bind(l, path, put);
  return (
    <>
      <Text {...f("language")} label="language" />
      <Text {...f("fluency")} label="fluency" placeholder="Native, fluent, B2" />
    </>
  );
};

/**
 * Renders the body of an interest entry.
 * @param props - the entry, path and updater
 */
const InterestBody = ({ item: n, path, put }: BodyProps<Interest>) => {
  const f = bind(n, path, put);
  return (
    <>
      <Text {...f("name")} label="interest" wide />
      <List {...f("keywords")} label="details" />
    </>
  );
};

export const SECTION_PROPS = {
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
