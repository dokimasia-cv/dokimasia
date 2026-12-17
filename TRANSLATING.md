# Translating Dokimasia

Every piece of text on the site lives in a locale folder. You never need to touch code to translate it.

## What to translate

| Folder                      | What it holds                                                                                            | Format         |
| --------------------------- | -------------------------------------------------------------------------------------------------------- | -------------- |
| `messages/en/*.json`        | Buttons, labels, findings, articles, page titles. One file per area of the site.                         | ICU messages   |
| `messages/en/briefs/*.json` | The take-home practice briefs, one file per brief, plus `_pool.json` for the shared decisions and traps. | Plain text     |
| `content/en/*.mdx`          | Long pages: privacy, terms and the Render API docs.                                                      | MDX (Markdown) |
| `lexicon/<code>.json`       | Words the site reads and grades resumes with in your language.                                           | Word lists     |

## Starting a locale

1. Copy `messages/en/` to `messages/<code>/` and `content/en/` to `content/<code>/`. Use a BCP 47 code such as `de`, `pt-BR` or `ja`.
2. Translate the values. Keep every key and the JSON structure as they are.
3. Ask a maintainer to add the code to `LOCALES` in `src/i18n/routing.ts`, and the language's own name for it (Deutsch, Español) to `LOCALE_NAMES` so it shows in the footer's language menu.

A file or key you have not translated yet falls back to English, so you can ship a locale part-done. You can also delete a key from your copy instead of leaving it in English: the check counts it as untranslated and shows the English.

## ICU messages

Most messages are plain sentences. Some have parts you must keep exactly as they are:

- **`{name}`** is a value filled in by the site, such as a number or a company name. Move it anywhere in the sentence, but do not rename or translate it.
- **`{n, plural, one {# day} other {# days}}`** picks a form by number. Translate the text inside each `{...}` branch, and add or drop the plural categories your language uses (`zero`, `one`, `two`, `few`, `many`, `other`). `other` is required. `#` is the number.
- **`{kind, select, yes {...} other {...}}`** picks a branch by a word the site passes. Translate the branch text, never the words before the `{` (`yes`, `other`).
- **`<link>cert rules</link>`**, `<b>`, `<time>` and other tags wrap a link or emphasis. Keep the tag names and translate the text between them.
- **Apostrophes:** write `''` for one apostrophe directly before a `{`, `}`, `<` or `#`, or anywhere the message already uses `''`. A lone apostrophe elsewhere, as in "don't", is fine.

## Brief files

The files in `briefs/` are plain text, not ICU. A `{` there is just a brace and nothing is filled in. Translate the string values; keep the keys, the arrays and their order.

## Lexicon files

`lexicon/<code>.json` is not translated text. It holds the words the site looks for in a resume written in your language. Seven files exist: `en`, `es`, `fr`, `de`, `pt`, `it` and `nl`. To add a language, copy `en.json` and replace every list, using `[]` for any list you leave empty.

Write words in lowercase. Accents are optional: the site strips them from both sides before it compares, so `formacion` also matches "Formación". A phrase with spaces matches across line breaks.

- **`detect`**: about a dozen short, common words ("the", "and", "of") that are frequent in your language and rare in the others. The site counts them to guess a resume's language.
- **`read`**: what the parser looks for to read the resume.
  - `headings`: section headings, by section (`work`, `education`, `skills` and the rest). Add every common wording.
  - `months`: 12 lists, January first, each with the full name and its abbreviations.
  - `present`, `to`, `since`: the words in "2021 – present", "2019 to 2021" and "since 2021".
  - `and`: the word that joins two headings, as in "Skills and Tools".
  - `contactLabels`: labels before a contact value, such as "phone" in "Phone: ...".
  - `cvTitles`: titles printed above the name, such as "curriculum vitae".
  - `linkedin`: labels from a LinkedIn PDF export in your language. `contact` is the sidebar heading, `page` and `of` are the words in its "Page 1 of 2" footer, and `lessThanYear` is how it shows a role that lasted under a year.
- **`write`**: how the site writes dates for a resume in your language, in the Markdown export, the skim view and the PDF.
  - `months`: 12 short month names as they should appear, January first ("ene.", "Jan."). Use `[]` to fall back to English.
  - `present`: the word for an ongoing role, as in "Mar 2023 - Present". One string, not a list.
- **`grade`**: lists the grader matches. A check runs only when its lists are filled, so an empty list turns that check off for your language.
  - `actionVerbs`: strong verbs that open a bullet, in the past tense ("built", "led").
  - `weakOpeners`: phrases that open a weak bullet ("responsible for", "helped").
  - `filler`: words that take up room and say nothing ("successfully", "in order to").
  - `vague`: words that hide the size of a claim ("various", "many", "worked on").
  - `buzzwords`: clichés in a summary or cover letter ("passionate", "team player").
  - `aiTells`: words that make writing read as AI-generated ("delve", "seamless").
  - `firstPerson`: first-person pronouns that a resume normally leaves out ("i", "my").
  - `letterOpeners`: stock cover-letter openings ("to whom it may concern").
  - `askWords`: words that ask for a next step at the end of a letter ("interview", "call").
  - `swapVerbs`: verbs the editor offers in place of a weak opener, grouped by what the bullet is about (`built`, `improved`, `led`, `fixed`, `analysed`, `communicated`). Write them as they should appear, capitalised and in the tense your language uses for resume bullets. Keep the group names; their labels are in `editor.json` under `bullets.intents`.

Grammar checks (passive voice, tense, -ing openers, reading level, title case and spelling) work only in English. A lexicon cannot turn them on.

`bun run i18n` reports a lexicon whose keys or lists differ from `en.json`.

## What stays in English

- Cert names, issuers, ATS product names, company names, study titles, authors and journals. They are proper names, and translating them would make them harder to look up.
- The drafted cover letter on the letter tab, because the grader that checks it reads English.
- `llms.txt`, which is written for language models.
- The share image (`og` in `seo.json` shows its text). One image serves every locale.

## Checking your work

```sh
bun install
bun run i18n            # errors: a message that does not parse, or a key, value or tag English lacks
bun dev                 # then open http://localhost:3000/<code>/
```

`bun run i18n` reports how many keys each locale still lacks. It fails when a translation uses a `{value}`, a tag or a select branch the English message does not have, since the site could not fill it in.

To see text that skipped translation, open `/en-XA/` in `bun dev`. That pseudo-locale accents every translated letter and pads it a third longer, so any plain English left on the page is a bug, and clipped text is a layout that will break in a longer language. Please report either.
