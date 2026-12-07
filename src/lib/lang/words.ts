/**
 * @file src/lib/lang/words.ts
 * @desc Section headings, month names and "present" words in the languages the parser reads
 *       besides English: Spanish, French, German, Portuguese, Italian and Dutch. Words are written
 *       without accents; readers fold text with fold() before they look words up. LinkedIn's
 *       own labels and the words a European CV puts in its header are here too.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { SectionName } from "../parse/sections";

/** Headings in other languages, by the section they open. */
export const FOREIGN_HEADINGS: [SectionName, string[]][] = [
  [
    "summary",
    [
      // es
      "extracto",
      "perfil",
      "perfil profesional",
      "resumen",
      "resumen profesional",
      "sobre mi",
      "acerca de mi",
      "objetivo",
      "objetivo profesional",
      // fr
      "profil",
      "profil professionnel",
      "resume",
      "a propos",
      "a propos de moi",
      "objectif",
      "objectif professionnel",
      // de
      "profil",
      "kurzprofil",
      "zusammenfassung",
      "uber mich",
      "persoenliches profil",
      "personliches profil",
      // pt
      "sobre",
      "sobre mim",
      "resumo",
      "resumo profissional",
      "objetivo profissional",
      // it
      "profilo",
      "profilo professionale",
      "riepilogo",
      "chi sono",
      "obiettivo",
      // nl
      "profiel",
      "samenvatting",
      "over mij",
      "doelstelling",
    ],
  ],
  [
    "work",
    [
      // es
      "experiencia",
      "experiencia laboral",
      "experiencia profesional",
      "historial laboral",
      "trayectoria profesional",
      "practicas",
      // fr
      "experience",
      "experiences",
      "experience professionnelle",
      "experiences professionnelles",
      "parcours professionnel",
      "stages",
      // de
      "berufserfahrung",
      "berufliche erfahrung",
      "beruflicher werdegang",
      "werdegang",
      "praktika",
      "erfahrung",
      // pt
      "experiencia profissional",
      "historico profissional",
      "estagios",
      // it
      "esperienza",
      "esperienze",
      "esperienza lavorativa",
      "esperienze lavorative",
      "esperienza professionale",
      "esperienze professionali",
      "tirocini",
      // nl
      "werkervaring",
      "ervaring",
      "loopbaan",
      "stages",
    ],
  ],
  [
    "education",
    [
      // es
      "educacion",
      "formacion",
      "formacion academica",
      "estudios",
      // fr
      "formation",
      "formations",
      "etudes",
      "cursus",
      "diplomes",
      // de
      "ausbildung",
      "bildung",
      "bildungsweg",
      "studium",
      "schulbildung",
      // pt
      "educacao",
      "formacao",
      "formacao academica",
      // it
      "istruzione",
      "formazione",
      "istruzione e formazione",
      "titoli di studio",
      // nl
      "opleiding",
      "opleidingen",
      "onderwijs",
    ],
  ],
  [
    "skills",
    [
      // LinkedIn sidebar "Top Skills" in each language
      "top skills",
      "aptitudes principales",
      "principales competences",
      "top kenntnisse",
      "principais competencias",
      "competenze principali",
      "belangrijkste vaardigheden",
      // es
      "habilidades",
      "competencias",
      "conocimientos",
      "habilidades tecnicas",
      "aptitudes",
      // fr
      "competences",
      "competences techniques",
      "savoir faire",
      // de
      "kenntnisse",
      "fahigkeiten",
      "faehigkeiten",
      "kompetenzen",
      "fachkenntnisse",
      "it kenntnisse",
      // pt
      "habilidades",
      "competencias tecnicas",
      "conhecimentos",
      // it
      "competenze",
      "competenze tecniche",
      "capacita",
      // nl
      "vaardigheden",
      "competenties",
      "kennis",
    ],
  ],
  [
    "projects",
    [
      "proyectos",
      "projets",
      "projekte",
      "projetos",
      "progetti",
      "projecten",
      "proyectos personales",
      "projets personnels",
    ],
  ],
  [
    "certificates",
    [
      "certificaciones",
      "certificados",
      "certifications",
      "zertifikate",
      "zertifizierungen",
      "certificacoes",
      "certificazioni",
      "certificaten",
      "certificeringen",
    ],
  ],
  [
    "awards",
    [
      "premios",
      "logros",
      "distinctions",
      "prix",
      "auszeichnungen",
      "premios e reconhecimentos",
      "premi",
      "honors awards",
      "reconocimientos y premios",
      "riconoscimenti e premi",
      "riconoscimenti",
      "prijzen",
    ],
  ],
  ["languages", ["idiomas", "langues", "sprachen", "sprachkenntnisse", "lingue", "talen"]],
  [
    "interests",
    [
      "intereses",
      "aficiones",
      "centres d'interet",
      "centres dinteret",
      "loisirs",
      "interessen",
      "hobbys",
      "interesses",
      "interessi",
      "hobby",
      "interesses",
    ],
  ],
  [
    "volunteer",
    [
      "voluntariado",
      "benevolat",
      "ehrenamt",
      "ehrenamtliches engagement",
      "engagement",
      "volontariato",
      "vrijwilligerswerk",
    ],
  ],
  [
    "publications",
    ["publicaciones", "publikationen", "publicacoes", "pubblicazioni", "publicaties"],
  ],
  [
    "other",
    [
      // A European CV's personal details block: birth date, nationality. Kept out of the section above.
      "datos personales",
      "informations personnelles",
      "etat civil",
      "personliche daten",
      "persoenliche daten",
      "angaben zur person",
      "dados pessoais",
      "informazioni personali",
      "dati personali",
      "persoonlijke gegevens",
      "personalia",
      "personal details",
      "personal information",
      "personal data",
    ],
  ],
  ["other", ["referencias", "references", "referenzen", "referencias", "referenze", "referenties"]],
];

/** Month names and common abbreviations, accents removed, to a 1-based month. */
export const MONTH_WORDS: Record<string, number> = {};
const MONTH_LISTS = [
  ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"],
  ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"],
  ["janv", "fevr", "mars", "avr", "mai", "juin", "juil", "aout", "sept", "oct", "nov", "dec"],
  ["jan", "feb", "marz", "apr", "mai", "jun", "jul", "aug", "sep", "okt", "nov", "dez"],
  ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"],
  ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"],
  ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"],
];
const MONTH_FULL = [
  "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre",
  "janvier fevrier mars avril mai juin juillet aout septembre octobre novembre decembre",
  "januar februar marz april mai juni juli august september oktober november dezember",
  "janeiro fevereiro marco abril maio junho julho agosto setembro outubro novembro dezembro",
  "gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre",
  "januari februari maart april mei juni juli augustus september oktober november december",
  "january february march april may june july august september october november december",
];
for (const list of [...MONTH_LISTS, ...MONTH_FULL.map((l) => l.split(" "))])
  for (const [i, m] of list.entries()) MONTH_WORDS[m] = i + 1;
MONTH_WORDS.maerz = 3;
MONTH_WORDS.setiembre = 9;
MONTH_WORDS.sept = 9;

/** Words that end an ongoing date range ("2021 – present"), accents removed. */
export const OPEN_WORDS = [
  "present",
  "current",
  "now",
  "ongoing",
  "today",
  "actualidad",
  "actual",
  "presente",
  "hoy",
  "aujourd'hui",
  "aujourdhui",
  "present",
  "en cours",
  "heute",
  "aktuell",
  "jetzt",
  "laufend",
  "atual",
  "atualmente",
  "o momento",
  "oggi",
  "in corso",
  "attuale",
  "heden",
  "nu",
  "huidig",
];

/** Titles a CV puts above the name. They are never the person's name. */
export const CV_TITLES = [
  "curriculum vitae",
  "curriculum",
  "cv",
  "resume",
  "lebenslauf",
  "hoja de vida",
  "curriculo",
  "levensloop",
];

/** Labels before a contact value ("Teléfono: ..."), folded. */
export const CONTACT_LABELS = [
  "e-?mail",
  "mail",
  "mobile",
  "phone",
  "tel(?:ephone)?",
  "cell",
  "web(?:site)?",
  "portfolio",
  "correo(?: electronico)?",
  "telefono",
  "movil",
  "celular",
  "courriel",
  "portable",
  "telephone",
  "telefon",
  "handy",
  "telemovel",
  "cellulare",
  "telefoon",
  "mobiel",
  "sitio web",
  "site web",
  "webseite",
  "sito web",
];

/** LinkedIn export: the sidebar Contact box heading in each language, folded. */
export const LINKEDIN_CONTACT = [
  "contact",
  "contactar",
  "coordonnees",
  "kontakt",
  "contato",
  "contatti",
];

/** LinkedIn export: the page footer, "Page 1 of 2", in each language, folded. */
export const LINKEDIN_FOOTER = /^(?:page|pagina|seite) \d+ (?:of|de|sur|von|di|van) \d+$/;

/** LinkedIn export: how long a role lasted, "(2 years 3 months)", in each language, folded. */
export const LINKEDIN_DURATION =
  /^\(?\s*(?:\d+\s+\p{L}+(?:\s+\d+\s+\p{L}+)?|less than a year|menos de un ano|moins d'un an|weniger als ein jahr|menos de um ano|meno di un anno|minder dan een jaar)\s*\)?$/u;
