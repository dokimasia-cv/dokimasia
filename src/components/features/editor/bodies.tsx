/**
 * @file src/components/features/editor/bodies.tsx
 * @desc The body of each kind of resume entry, and how each section names and summarises its entries.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { useCallback } from "react";
import type { Translator } from "@/i18n/client";
import { useT } from "@/i18n/client";
import type { Messages } from "@/i18n/types";
import { checkUrl } from "@/lib/edit/validate";
import type {
  Award,
  Certificate,
  Education,
  Interest,
  Language,
  Project,
  Publication,
  Skill,
  Volunteer,
  Work,
} from "@/lib/resume/types";
import { Bullets } from "./bullets";
import { Entries } from "./entries";
import { Area, type BodyProps, bind, DateField, List, type SetList, Text } from "./fields";

/** The editor's translator, which the sub-line helpers below format with. */
type T = Translator<Messages["editor"]>;

/**
 * Format a date range for an entry's sub line.
 * @param t - the editor translator
 * @param start - start date
 * @param end - end date
 * @param open - whether a missing end means present
 * @returns "start to end", or an empty string when both are missing
 */
const span = (t: T, start?: string, end?: string, open = false) =>
  start || end
    ? t("entry.span", {
        start: start ?? t("entry.unknown"),
        end: end ?? (open ? t("entry.present") : t("entry.unknown")),
      })
    : "";
/**
 * Format a count with its noun, or nothing when the count is zero.
 * @param t - the editor translator
 * @param key - the plural message
 * @param n - the count
 * @returns text such as "3 bullets", or an empty string
 */
const count = (t: T, key: "entry.bullets" | "entry.clients", n: number | undefined) =>
  n ? t(key, { n }) : "";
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
 * @param t - the editor translator
 * @returns the sub line
 */
const roleSub = (w: Work, t: T) =>
  join(
    span(t, w.startDate, w.endDate, true),
    count(t, "entry.bullets", w.highlights?.length),
    count(t, "entry.clients", w.engagements?.length),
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
  const tf = useT("editor", "fields");
  const f = bind(w, path, put);
  return (
    <>
      <Text {...f("position")} label={client ? tf("roleOptional") : tf("position")} />
      <Text {...f("name")} label={client ? tf("client") : tf("company")} />
      <DateField {...f("startDate")} label={tf("start")} />
      <DateField {...f("endDate")} label={tf("endBlankIfCurrent")} open />
      {!client && <Text {...f("location")} label={tf("location")} />}
      <Text {...f("url")} label={tf("link")} type="url" check={checkUrl} wide={client} />
      <Area {...f("summary")} label={tf("summaryOptional")} rows={2} />
      <Bullets {...f("highlights")} label={tf("bullets")} what={what} current={!w.endDate} />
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
  const t = useT("editor");
  return (
    <>
      <WorkFields item={w} path={path} put={put} what={what} />
      <Entries<Work>
        title={t("entry.engagements")}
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
        <Text {...f("engagementsTitle")} wide label={t("entry.engagementsTitle")} />
      )}
    </>
  );
};

/**
 * Renders the body of a project entry.
 * @param props - the entry, path, updater and accessible name
 */
const ProjectBody = ({ item: p, path, put, what }: BodyProps<Project>) => {
  const tf = useT("editor", "fields");
  const f = bind(p, path, put);
  return (
    <>
      <Text {...f("name")} label={tf("name")} />
      <Text {...f("url")} label={tf("link")} type="url" check={checkUrl} />
      <DateField {...f("startDate")} label={tf("startOptional")} />
      <DateField {...f("endDate")} label={tf("endOptional")} />
      <List {...f("keywords")} label={tf("tech")} />
      <Area {...f("description")} label={tf("description")} rows={2} />
      <Bullets {...f("highlights")} label={tf("bullets")} what={what} current />
    </>
  );
};

/**
 * Renders the body of a skill group entry.
 * @param props - the entry, path and updater
 */
const SkillBody = ({ item: s, path, put }: BodyProps<Skill>) => {
  const tf = useT("editor", "fields");
  const f = bind(s, path, put);
  return (
    <>
      <Text {...f("name")} label={tf("group")} placeholder={tf("languages")} wide />
      <List {...f("keywords")} label={tf("skills")} />
    </>
  );
};

/**
 * Renders the body of an education entry.
 * @param props - the entry, path and updater
 */
const EducationBody = ({ item: e, path, put }: BodyProps<Education>) => {
  const tf = useT("editor", "fields");
  const f = bind(e, path, put);
  return (
    <>
      <Text {...f("institution")} label={tf("institution")} wide />
      <Text {...f("studyType")} label={tf("degree")} placeholder={tf("bs")} />
      <Text {...f("area")} label={tf("area")} />
      <DateField {...f("startDate")} label={tf("start")} />
      <DateField {...f("endDate")} label={tf("end")} />
      <Text {...f("score")} label={tf("gpaOrGradeOptional")} />
    </>
  );
};

/**
 * Renders the body of a volunteer entry.
 * @param props - the entry, path, updater and accessible name
 */
const VolunteerBody = ({ item: v, path, put, what }: BodyProps<Volunteer>) => {
  const tf = useT("editor", "fields");
  const f = bind(v, path, put);
  return (
    <>
      <Text {...f("position")} label={tf("role")} />
      <Text {...f("organization")} label={tf("organisation")} />
      <DateField {...f("startDate")} label={tf("start")} />
      <DateField {...f("endDate")} label={tf("endBlankIfCurrent")} open />
      <Text {...f("url")} label={tf("link")} type="url" check={checkUrl} wide />
      <Area {...f("summary")} label={tf("summaryOptional")} rows={2} />
      <Bullets {...f("highlights")} label={tf("bullets")} what={what} current={!v.endDate} />
    </>
  );
};

/**
 * Renders the body of an award entry.
 * @param props - the entry, path and updater
 */
const AwardBody = ({ item: a, path, put }: BodyProps<Award>) => {
  const tf = useT("editor", "fields");
  const f = bind(a, path, put);
  return (
    <>
      <Text {...f("title")} label={tf("title")} />
      <Text {...f("awarder")} label={tf("awardedBy")} />
      <DateField {...f("date")} label={tf("date")} />
      <Area {...f("summary")} label={tf("summaryOptional")} rows={2} />
    </>
  );
};

/**
 * Renders the body of a certificate entry.
 * @param props - the entry, path and updater
 */
const CertificateBody = ({ item: c, path, put }: BodyProps<Certificate>) => {
  const tf = useT("editor", "fields");
  const f = bind(c, path, put);
  return (
    <>
      <Text {...f("name")} label={tf("name")} />
      <Text {...f("issuer")} label={tf("issuer")} />
      <DateField {...f("date")} label={tf("date")} />
      <Text {...f("url")} label={tf("link")} type="url" check={checkUrl} />
    </>
  );
};

/**
 * Renders the body of a publication entry.
 * @param props - the entry, path and updater
 */
const PublicationBody = ({ item: p, path, put }: BodyProps<Publication>) => {
  const tf = useT("editor", "fields");
  const f = bind(p, path, put);
  return (
    <>
      <Text {...f("name")} label={tf("title")} wide />
      <Text {...f("publisher")} label={tf("publisherOrVenue")} />
      <DateField {...f("releaseDate")} label={tf("date")} />
      <Text {...f("url")} label={tf("link")} type="url" check={checkUrl} wide />
      <Area {...f("summary")} label={tf("summaryOptional")} rows={2} />
    </>
  );
};

/**
 * Renders the body of a spoken language entry.
 * @param props - the entry, path and updater
 */
const LanguageBody = ({ item: l, path, put }: BodyProps<Language>) => {
  const tf = useT("editor", "fields");
  const f = bind(l, path, put);
  return (
    <>
      <Text {...f("language")} label={tf("language")} />
      <Text {...f("fluency")} label={tf("fluency")} placeholder={tf("nativeFluentB2")} />
    </>
  );
};

/**
 * Renders the body of an interest entry.
 * @param props - the entry, path and updater
 */
const InterestBody = ({ item: n, path, put }: BodyProps<Interest>) => {
  const tf = useT("editor", "fields");
  const f = bind(n, path, put);
  return (
    <>
      <Text {...f("name")} label={tf("interest")} wide />
      <List {...f("keywords")} label={tf("details")} />
    </>
  );
};

export const SECTION_PROPS = {
  work: { noun: "role", label: roleLabel, sub: roleSub, Body: WorkBody },
  projects: {
    noun: "project",
    label: (p: Project) => p.name ?? "",
    sub: (p: Project, t: T) =>
      join(p.keywords?.slice(0, 4).join(", "), count(t, "entry.bullets", p.highlights?.length)),
    Body: ProjectBody,
  },
  skills: {
    noun: "skillGroup",
    label: (s: Skill) => s.name ?? s.keywords?.slice(0, 3).join(", ") ?? "",
    sub: (s: Skill) => (s.name ? (s.keywords?.join(", ") ?? "") : ""),
    Body: SkillBody,
  },
  education: {
    noun: "education",
    label: (e: Education) => e.institution ?? "",
    sub: (e: Education, t: T) =>
      join([e.studyType, e.area].filter(Boolean).join(" "), span(t, e.startDate, e.endDate)),
    Body: EducationBody,
  },
  volunteer: {
    noun: "volunteer",
    label: (v: Volunteer) => [v.position, v.organization].filter(Boolean).join(" @ "),
    sub: (v: Volunteer, t: T) =>
      join(span(t, v.startDate, v.endDate, true), count(t, "entry.bullets", v.highlights?.length)),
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
