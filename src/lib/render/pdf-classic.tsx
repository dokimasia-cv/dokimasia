import { Document, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { webHref } from "../portfolio/url";
import type { Resume, SectionKey } from "../resume/types";
import { sectionOrder } from "../resume/validate";
import { emphasisTerms, emphasize } from "./emphasis";
import { showDate, showRange } from "./dates";

// Single column, Helvetica, dense. Ported from the dvh.sh resume. ATS-safe: no tables, images or columns.
const s = StyleSheet.create({
  page: { paddingVertical: 20, paddingHorizontal: 24, fontFamily: "Helvetica", fontSize: 9, lineHeight: 1.32, color: "#111111" },
  name: { fontSize: 14, fontFamily: "Helvetica-Bold", textAlign: "center", marginBottom: 3 },
  headline: { textAlign: "center", color: "#333333", marginBottom: 3 },
  contact: { textAlign: "center", marginBottom: 8 },
  link: { color: "#1a4fb5", textDecoration: "none" },
  muted: { color: "#555555" },
  section: { fontSize: 10, fontFamily: "Helvetica-Bold", marginTop: 6, marginBottom: 4, borderBottom: "1px solid #bbbbbb", paddingBottom: 2 },
  entry: { marginBottom: 6 },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  title: { fontSize: 10, fontFamily: "Helvetica-Bold" },
  bullet: { flexDirection: "row", marginLeft: 8 },
  dot: { marginRight: 4 },
  bold: { fontFamily: "Helvetica-Bold" },
  small: { fontSize: 8, color: "#555555" },
});

const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+$/;

// Resume text is untrusted: a link in the exported PDF is http(s) or nothing.
function Url({ url }: { url: string }) {
  const to = webHref(url);
  return to ? <Link style={s.link} src={to}>{bare(url)}</Link> : <Text style={s.muted}>{bare(url)}</Text>;
}

function bare(url: string): string {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

// "**x**" in resume text renders bold.
function rich(text: string, terms: string[]) {
  return emphasize(text, terms).map((p, i) => (p.bold ? <Text key={i} style={s.bold}>{p.text}</Text> : p.text));
}

function Bullets({ items, terms }: { items?: string[]; terms: string[] }) {
  return (
    <>
      {(items ?? []).map((h, i) => (
        <View key={i} style={s.bullet}>
          <Text style={s.dot}>•</Text>
          <Text style={{ flex: 1 }}>{rich(h, terms)}</Text>
        </View>
      ))}
    </>
  );
}

// One line of text per item: "Title, detail" on the left and a date on the right when there is one.
function Row({ title, detail, date, url }: { title?: string; detail?: string; date?: string; url?: string }) {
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
              {w.summary && <Text>{rich(w.summary, terms)}</Text>}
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
                      {e.summary && <Text>{rich(e.summary, terms)}</Text>}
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
              {p.description && <Text>{rich(p.description, terms)}</Text>}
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
              {v.summary && <Text>{rich(v.summary, terms)}</Text>}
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
              {a.summary && <Text>{rich(a.summary, terms)}</Text>}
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
              {p.summary && <Text>{rich(p.summary, terms)}</Text>}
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

export function ClassicPdf({ resume }: { resume: Resume }) {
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
    <Document title={b.name ? `${b.name} resume` : "Resume"} author={b.name}>
      <Page size="LETTER" style={s.page}>
        {b.name && <Text style={s.name}>{b.name}</Text>}
        {b.label && <Text style={s.headline}>{b.label}</Text>}
        <Text style={s.contact}>
          {contacts.map((c, i) => (
            <Text key={c.text}>
              {i > 0 && <Text style={s.muted}>{"  |  "}</Text>}
              {c.href ? <Link style={s.link} src={c.href}>{c.text}</Link> : <Text style={s.muted}>{c.text}</Text>}
            </Text>
          ))}
        </Text>
        {b.summary && <Text style={{ marginBottom: 4 }}>{rich(b.summary, terms)}</Text>}

        {sectionOrder(resume).map((key) => (
          <Section key={key} name={key} resume={resume} terms={terms} />
        ))}
      </Page>
    </Document>
  );
}
