# Translating Dokimasia

Every piece of text on the site lives in a locale folder. You never need to touch code to translate it.

## What to translate

| Folder | What it holds | Format |
| --- | --- | --- |
| `messages/en/*.json` | Buttons, labels, findings, articles, page titles. One file per area of the site. | ICU messages |
| `messages/en/briefs/*.json` | The take-home practice briefs, one file per brief, plus `_pool.json` for the shared decisions and traps. | Plain text |
| `content/en/*.mdx` | Long pages: privacy, terms and the Render API docs. | MDX (Markdown) |

## Starting a locale

1. Copy `messages/en/` to `messages/<code>/` and `content/en/` to `content/<code>/`. Use a BCP 47 code such as `de`, `pt-BR` or `ja`.
2. Translate the values. Keep every key and the JSON structure as they are.
3. Ask a maintainer to add the code to `LOCALES` in `src/i18n/routing.ts`, and the language's own name for it (Deutsch, Español) to `LOCALE_NAMES` so it shows in the footer's language menu.
4. If resumes in your language use section headings, month names or words for "present" that the parser misses, add them to `src/lib/parse/lexicon.ts`.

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
