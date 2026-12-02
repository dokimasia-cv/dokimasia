import { Document, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { Resume } from "../resume/types";
import { emphasisTerms, emphasize } from "./emphasis";
import { showRange } from "./dates";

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

function href(url: string): string {
  return url.startsWith("http") ? url : `https://${url}`;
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

export function ClassicPdf({ resume }: { resume: Resume }) {
  const terms = emphasisTerms(resume);
  const b = resume.basics;
  const links = [b.url, ...(b.profiles ?? []).map((p) => p.url)].filter((u): u is string => !!u);
  // Plain " | " separators so parsers split contact details cleanly.
  const contacts: { text: string; href?: string }[] = [
    ...(b.email ? [{ text: b.email, href: `mailto:${b.email}` }] : []),
    ...(b.phone ? [{ text: b.phone }] : []),
    ...links.map((u) => ({ text: bare(u), href: href(u) })),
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

        {!!resume.work?.length && <Text style={s.section}>Experience</Text>}
        {resume.work?.map((w, i) => (
          <View key={i} style={s.entry} wrap={!!w.engagements?.length}>
            <View style={s.row}>
              <Text style={s.title}>{[w.position, w.name].filter(Boolean).join(" | ")}</Text>
              <Text style={s.muted}>{showRange(w.startDate, w.endDate)}</Text>
            </View>
            {w.summary && <Text>{rich(w.summary, terms)}</Text>}
            <Bullets items={w.highlights} terms={terms} />
            {w.url && <Link style={s.link} src={href(w.url)}>{bare(w.url)}</Link>}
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
                    {e.url && <Link style={s.link} src={href(e.url)}>{bare(e.url)}</Link>}
                  </View>
                ))}
              </View>
            )}
          </View>
        ))}

        {!!resume.projects?.length && <Text style={s.section}>Projects</Text>}
        {resume.projects?.map((p, i) => (
          <View key={i} style={s.entry} wrap={false}>
            <View style={s.row}>
              <Text style={s.title}>{p.name}</Text>
              {p.url && <Link style={s.link} src={href(p.url)}>{bare(p.url)}</Link>}
            </View>
            {!!p.keywords?.length && <Text style={s.small}>{p.keywords.join(", ")}</Text>}
            {p.description && <Text>{rich(p.description, terms)}</Text>}
            <Bullets items={p.highlights} terms={terms} />
          </View>
        ))}

        {!!resume.skills?.length && <Text style={s.section}>Skills</Text>}
        {resume.skills?.map((sk, i) => (
          <Text key={i} style={{ marginBottom: 1.5 }}>
            {sk.name && <Text style={s.bold}>{sk.name}: </Text>}
            {(sk.keywords ?? []).join(", ")}
          </Text>
        ))}

        {!!resume.education?.length && <Text style={s.section}>Education</Text>}
        {resume.education?.map((e, i) => (
          <View key={i} style={s.row}>
            <Text>
              {e.institution}
              {(e.studyType || e.area) && <Text style={s.bold}>, {[e.studyType, e.area].filter(Boolean).join(", ")}</Text>}
            </Text>
            <Text style={s.muted}>{showRange(e.startDate, e.endDate)}</Text>
          </View>
        ))}
      </Page>
    </Document>
  );
}
