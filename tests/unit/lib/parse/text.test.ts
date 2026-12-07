/**
 * @file tests/unit/lib/parse/text.test.ts
 * @desc Turning pasted plain text into a resume.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { expect, test } from "vitest";
import { textToResume } from "@/lib/parse/text";

const TEXT = `Jane Example
Backend Engineer
jane@example.dev | +1 555 010 0199 | github.com/janeexample | Austin, TX

Experience
Senior Engineer, Acme Corp    Jan 2021 - Present
- Cut API latency 40% by adding Redis caching
- Led a team of 4 engineers

Software Engineer | Globex (Mar 2018 - Dec 2020)
• Built the billing service in Go
  and its test suite

EDUCATION
State University, BS Computer Science  2014 - 2018

Skills:
Languages: Go, Python, TypeScript
`;

test("pasted text becomes a resume", () => {
  const r = textToResume(TEXT);
  expect(r.basics).toMatchObject({
    name: "Jane Example",
    label: "Backend Engineer",
    email: "jane@example.dev",
    phone: "+1 555 010 0199",
  });
  expect(r.basics.profiles?.[0]).toMatchObject({
    network: "GitHub",
    url: "https://github.com/janeexample",
  });
  expect(r.work).toEqual([
    {
      position: "Senior Engineer",
      name: "Acme Corp",
      startDate: "2021-01",
      highlights: ["Cut API latency 40% by adding Redis caching", "Led a team of 4 engineers"],
    },
    {
      position: "Software Engineer",
      name: "Globex",
      startDate: "2018-03",
      endDate: "2020-12",
      highlights: ["Built the billing service in Go and its test suite"],
    },
  ]);
  expect(r.education?.[0]).toMatchObject({
    institution: "State University",
    startDate: "2014",
    endDate: "2018",
  });
  expect(r.skills).toEqual([{ name: "Languages", keywords: ["Go", "Python", "TypeScript"] }]);
  expect(r.meta?.dokimasia?.sectionOrder).toEqual(["work", "education", "skills"]);
});

test("text with nothing recognisable gives an empty resume, not an error", () => {
  expect(textToResume("\n\n").basics).toEqual({});
});

const SPANISH = `María Ejemplo
Ingeniera de Software
maria@example.dev | Madrid

Experiencia profesional
Ingeniera Backend, Acme    marzo de 2021 - actualidad
- Reduje la latencia de la API un 40 % con una caché en Redis

Desarrolladora | Globex (01/2018 – 12/2020)
- Construí el servicio de facturación en Go

Formación
Universidad Complutense, Grado en Informática  2014 - 2018

Habilidades
Go, Python, TypeScript
`;

test("a Spanish resume finds its sections and dates", () => {
  const r = textToResume(SPANISH);
  expect(r.basics.name).toBe("María Ejemplo");
  expect(r.work?.map((w) => [w.startDate, w.endDate])).toEqual([
    ["2021-03", undefined],
    ["2018-01", "2020-12"],
  ]);
  expect(r.education?.[0]?.startDate).toBe("2014");
  expect(r.skills?.length).toBeGreaterThan(0);
});

test("German headings and dotted dates parse", () => {
  const r = textToResume(`Max Muster
Entwickler

Berufserfahrung
Entwickler, Beispiel GmbH    03.2019 – heute
- Baute die Zahlungsplattform

Ausbildung
TU München, Informatik  10.2014 – 09.2018
`);
  expect(r.work?.[0]).toMatchObject({ startDate: "2019-03" });
  expect(r.work?.[0]?.endDate).toBeUndefined();
  expect(r.education?.[0]).toMatchObject({ startDate: "2014-10", endDate: "2018-09" });
});

test("a CV title above the name and foreign contact labels are skipped", () => {
  const r = textToResume(`Lebenslauf
Max Muster
Telefon: +49 30 1234567 | E-Mail: max@example.de

Berufserfahrung
Entwickler, Beispiel GmbH    03.2019 – heute
`);
  expect(r.basics).toMatchObject({
    name: "Max Muster",
    phone: "+49 30 1234567",
    email: "max@example.de",
  });
});
