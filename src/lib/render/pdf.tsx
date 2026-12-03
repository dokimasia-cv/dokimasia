import { createContext, useContext } from "react";
import { Document, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { webHref } from "../portfolio/url";
import type { DocType, Region, Resume, SectionKey } from "../resume/types";
import { sectionOrder } from "../resume/validate";
import { emphasisTerms, emphasize } from "./emphasis";
import { showDate, showRange } from "./dates";
import { FONTS, pageSize, PRESETS, templateOf, type Template } from "./template";
import { isRegion } from "../grade/region";

// One renderer for every template. Single column, no tables, images or columns,
// so ATS read it in order. The classic preset is the original dvh.sh layout.
function styles(t: Template) {
  const body = FONTS[t.font.body];
  const head = FONTS[t.font.heading];
  const z = t.font.size;
  const tight = t.density === "compact";
  const gap = (n: number) => (tight ? n * 0.7 : n);
  const headColor = t.headings.color === "accent" ? t.accent : "#111111";
  return StyleSheet.create({
    page: { paddingVertical: t.page.y, paddingHorizontal: t.page.x, fontFamily: body.regular, fontSize: z, lineHeight: tight ? 1.2 : 1.32, color: "#111111" },
    name: { fontSize: z + 5, fontFamily: head.bold, textAlign: t.header, marginBottom: 3, color: headColor },
    headline: { textAlign: t.header, color: "#333333", marginBottom: 3 },
    contact: { textAlign: t.header, marginBottom: gap(8) },
    link: { color: t.accent, textDecoration: "none" },
    muted: { color: "#555555" },
    section: {
      fontSize: z + 1,
      fontFamily: head.bold,
      color: headColor,
      marginTop: gap(6),
      marginBottom: gap(4),
      ...(t.headings.style === "caps" ? { textTransform: "uppercase" as const, letterSpacing: 0.8 } : {}),
      ...(t.headings.style === "rule" ? { borderBottom: "1px solid #bbbbbb", paddingBottom: 2 } : {}),
    },
    entry: { marginBottom: gap(6) },
    row: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
    title: { fontSize: z + 1, fontFamily: body.bold },
    bullet: { flexDirection: "row", marginLeft: 8 },
    dot: { marginRight: 4 },
    bold: { fontFamily: body.bold },
    small: { fontSize: z - 1, color: "#555555" },
  });
}
type Styles = ReturnType<typeof styles>;
const S = createContext<Styles>(styles(PRESETS.classic));

const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+$/;

// Resume text is untrusted: a link in the exported PDF is http(s) or nothing.
function Url({ url }: { url: string }) {
  const s = useContext(S);
  const to = webHref(url);
  return to ? <Link style={s.link} src={to}>{bare(url)}</Link> : <Text style={s.muted}>{bare(url)}</Text>;
}

function bare(url: string): string {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

// "**x**" in resume text renders bold.
function Rich({ text, terms }: { text: string; terms: string[] }) {
  const s = useContext(S);
  return <>{emphasize(text, terms).map((p, i) => (p.bold ? <Text key={i} style={s.bold}>{p.text}</Text> : p.text))}</>;
}

function Bullets({ items, terms }: { items?: string[]; terms: string[] }) {
  const s = useContext(S);
  return (
    <>
      {(items ?? []).map((h, i) => (
        <View key={i} style={s.bullet}>
          <Text style={s.dot}>•</Text>
          <Text style={{ flex: 1 }}><Rich text={h} terms={terms} /></Text>
        </View>
      ))}
    </>
  );
}

// One line of text per item: "Title, detail" on the left and a date on the right when there is one.
function Row({ title, detail, date, url }: { title?: string; detail?: string; date?: string; url?: string }) {
  const s = useContext(S);
  return (
    <View style={s.row}>
      <Text>
        {title && <Text style={s.bold}>{title}</Text>}
        {detail && `${title ? ", " : ""}${detail}`}
        {url && <Text>{"  "}<Url url={url} /></Text>}
      </Text>
      {date && <Text style={s.muted}>{date}</Text>}
    </View>
  );
}

function Section({ name, resume, terms }: { name: SectionKey; resume: Resume; terms: string[] }) {
  const s = useContext(S);
  switch (name) {
    case "work":
      if (!resume.work?.length) return null;
      return (
        <>
          <Text style={s.section}>Experience</Text>
          {resume.work.map((w, i) => (
            <View key={i} style={s.entry} wrap={!!w.engagements?.length}>
              <View style={s.row}>
                <Text style={s.title}>{[w.position, w.name].filter(Boolean).join(" | ")}</Text>
                <Text style={s.muted}>{showRange(w.startDate, w.endDate)}</Text>
              </View>
              {w.summary && <Text><Rich text={w.summary} terms={terms} /></Text>}
              <Bullets items={w.highlights} terms={terms} />
              {w.url && <Url url={w.url} />}
              {!!w.engagements?.length && (
                <View style={{ marginLeft: 12, marginTop: 3 }}>
                  {w.engagementsTitle && <Text style={s.bold}>{w.engagementsTitle}</Text>}
                  {w.engagements.map((e, j) => (
                    <View key={j} style={{ marginTop: 3 }} wrap={false}>
                      <View style={s.row}>
                        <Text style={s.title}>{[e.position, e.name].filter(Boolean).join(" | ")}</Text>
                        <Text style={s.muted}>{showRange(e.startDate, e.endDate)}</Text>
                      </View>
                      {e.summary && <Text><Rich text={e.summary} terms={terms} /></Text>}
                      <Bullets items={e.highlights} terms={terms} />
                      {e.url && <Url url={e.url} />}
                    </View>
                  ))}
                </View>
              )}
            </View>
          ))}
        </>
      );
    case "projects":
      if (!resume.projects?.length) return null;
      return (
        <>
          <Text style={s.section}>Projects</Text>
          {resume.projects.map((p, i) => (
            <View key={i} style={s.entry} wrap={false}>
              <View style={s.row}>
                <Text style={s.title}>{p.name}</Text>
                {p.url && <Url url={p.url} />}
              </View>
              {!!p.keywords?.length && <Text style={s.small}>{p.keywords.join(", ")}</Text>}
              {p.description && <Text><Rich text={p.description} terms={terms} /></Text>}
              <Bullets items={p.highlights} terms={terms} />
            </View>
          ))}
        </>
      );
    case "skills":
      if (!resume.skills?.length) return null;
      return (
        <>
          <Text style={s.section}>Skills</Text>
          {resume.skills.map((sk, i) => (
            <Text key={i} style={{ marginBottom: 1.5 }}>
              {sk.name && <Text style={s.bold}>{sk.name}{sk.keywords?.length ? ": " : ""}</Text>}
              {(sk.keywords ?? []).join(", ")}
            </Text>
          ))}
        </>
      );
    case "education":
      if (!resume.education?.length) return null;
      return (
        <>
          <Text style={s.section}>Education</Text>
          {resume.education.map((e, i) => (
            <View key={i} style={s.row}>
              <Text>
                {e.institution}
                {(e.studyType || e.area) && <Text style={s.bold}>, {[e.studyType, e.area].filter(Boolean).join(", ")}</Text>}
                {e.score && `, ${/[a-z%/:]/i.test(e.score) ? e.score : `GPA ${e.score}`}`}
              </Text>
              <Text style={s.muted}>{showRange(e.startDate, e.endDate)}</Text>
            </View>
          ))}
        </>
      );
    case "volunteer":
      if (!resume.volunteer?.length) return null;
      return (
        <>
          <Text style={s.section}>Volunteering</Text>
          {resume.volunteer.map((v, i) => (
            <View key={i} style={s.entry} wrap={false}>
              <View style={s.row}>
                <Text style={s.title}>{[v.position, v.organization].filter(Boolean).join(" | ")}</Text>
                <Text style={s.muted}>{showRange(v.startDate, v.endDate)}</Text>
              </View>
              {v.summary && <Text><Rich text={v.summary} terms={terms} /></Text>}
              <Bullets items={v.highlights} terms={terms} />
              {v.url && <Url url={v.url} />}
            </View>
          ))}
        </>
      );
    case "awards":
      if (!resume.awards?.length) return null;
      return (
        <>
          <Text style={s.section}>Awards</Text>
          {resume.awards.map((a, i) => (
            <View key={i} style={{ marginBottom: 1.5 }}>
              <Row title={a.title} detail={a.awarder} date={showDate(a.date)} />
              {a.summary && <Text><Rich text={a.summary} terms={terms} /></Text>}
            </View>
          ))}
        </>
      );
    case "certificates":
      if (!resume.certificates?.length) return null;
      return (
        <>
          <Text style={s.section}>Certifications</Text>
          {resume.certificates.map((c, i) => (
            <Row key={i} title={c.name} detail={c.issuer} date={showDate(c.date)} url={c.url} />
          ))}
        </>
      );
    case "publications":
      if (!resume.publications?.length) return null;
      return (
        <>
          <Text style={s.section}>Publications</Text>
          {resume.publications.map((p, i) => (
            <View key={i} style={{ marginBottom: 1.5 }}>
              <Row title={p.name} detail={p.publisher} date={showDate(p.releaseDate)} url={p.url} />
              {p.summary && <Text><Rich text={p.summary} terms={terms} /></Text>}
            </View>
          ))}
        </>
      );
    case "languages":
      if (!resume.languages?.length) return null;
      return (
        <>
          <Text style={s.section}>Languages</Text>
          <Text>{resume.languages.filter((l) => l.language).map((l) => `${l.language}${l.fluency ? ` (${l.fluency})` : ""}`).join(", ")}</Text>
        </>
      );
    case "interests":
      if (!resume.interests?.length) return null;
      return (
        <>
          <Text style={s.section}>Interests</Text>
          <Text>{resume.interests.filter((n) => n.name || n.keywords?.length).map((n) => [n.name, n.keywords?.length ? (n.name ? `(${n.keywords.join(", ")})` : n.keywords.join(", ")) : ""].filter(Boolean).join(" ")).join(", ")}</Text>
        </>
      );
  }
}

type Props = { resume: Resume; template?: Template; region?: Region; docType?: DocType };

// Template, region and document type default to what the resume's meta says.
export function ResumePdf({ resume, template = templateOf(resume), region, docType }: Props) {
  const m = resume.meta?.dokimasia;
  region ??= isRegion(m?.region) ? m.region : undefined;
  docType ??= m?.docType === "cv" ? "cv" : "resume";
  const s = styles(template);
  const kind = docType === "cv" ? "CV" : "resume";
  const terms = emphasisTerms(resume);
  const b = resume.basics;
  const links = [b.url, ...(b.profiles ?? []).map((p) => p.url)].filter((u): u is string => !!u);
  // Plain " | " separators so parsers split contact details cleanly.
  const contacts: { text: string; href?: string }[] = [
    ...(b.email ? [{ text: b.email, href: EMAIL.test(b.email) ? `mailto:${b.email}` : undefined }] : []),
    ...(b.phone ? [{ text: b.phone }] : []),
    ...links.map((u) => ({ text: bare(u), href: webHref(u) })),
    ...(b.location?.address || b.location?.city ? [{ text: (b.location.address ?? b.location.city)! }] : []),
  ];
  return (
    <S.Provider value={s}>
    <Document title={b.name ? `${b.name} ${kind}` : kind[0].toUpperCase() + kind.slice(1)} author={b.name} producer="Dokimasia" creator="Dokimasia">
      <Page size={pageSize(template, region)} style={s.page}>
        {b.name && <Text style={s.name}>{b.name}</Text>}
        {b.label && <Text style={s.headline}>{b.label}</Text>}
        <Text style={s.contact}>
          {contacts.map((c, i) => (
            <Text key={i}>
              {i > 0 && <Text style={s.muted}>{"  |  "}</Text>}
              {c.href ? <Link style={s.link} src={c.href}>{c.text}</Link> : <Text style={s.muted}>{c.text}</Text>}
            </Text>
          ))}
        </Text>
        {b.summary && <Text style={{ marginBottom: 4 }}><Rich text={b.summary} terms={terms} /></Text>}

        {sectionOrder(resume).map((key) => (
          <Section key={key} name={key} resume={resume} terms={terms} />
        ))}
      </Page>
    </Document>
    </S.Provider>
  );
}
