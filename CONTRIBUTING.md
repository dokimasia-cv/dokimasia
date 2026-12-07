# Contributing to Dokimasia

The [org-wide guidelines](https://github.com/dokimasia-cv/.github/blob/main/CONTRIBUTING.md) apply; this file covers this repo.

## Setup

You need [Bun](https://bun.sh) 1.4 or newer (the exact version is pinned in `package.json`).

```sh
git clone https://github.com/dokimasia-cv/dokimasia
cd dokimasia
bun install
bun dev
```

The site runs at http://localhost:3000. The portfolio check and AI review stay off unless you run your own Worker; see [worker/README.md](worker/README.md).

To see how the parser and grader read a PDF without the browser:

```sh
bun run dump -t items resume.pdf     # raw text items
bun run dump -t lines resume.pdf     # parsed lines with size, bold and cells
bun run dump -t ats resume.pdf       # reading order; "-" marks text the parser dropped
bun run dump -t resume resume.pdf    # the JSON Resume it becomes
bun run dump -t grade resume.pdf     # the full grade (--region, --doc resume|cv)
bun run dump -t path resume.pdf      # the steps toward 100
bun run dump -t summary *.pdf        # one line per file: scores and what was parsed
```

## Before you open a PR

```sh
bun run test
bun run check
bunx next typegen && bunx tsc --noEmit
bun run build
```

CI runs the same checks, plus `bun audit`, CodeQL and a secret scan.

## Kinds of change

- **A bug fix:** add a test that fails without the fix.
- **A new rule:** put it in the right file under `src/lib/grade/rules/`, add its points to `weights.ts`, put its title, `why` and messages in `messages/en/rules.json` in words a job seeker would understand, and add a test that it fires and one that it doesn't.
- **A weight change:** link the study. Add it to `src/data/studies.json` with its DOI and the rule ids it backs. It shows up on the sources page automatically.
- **A new region:** add it to `src/lib/grade/region.ts` with a source for each norm (photo, page length, date format, personal data).
- **A translation:** see [TRANSLATING.md](TRANSLATING.md). New text in code goes in `messages/en/`, never inline. `bun run i18n -- --strict` fails on inline text.
- **A resume language:** fill in `lexicon/<code>.json`, as TRANSLATING.md describes. No code changes needed.
- **UI:** keep it keyboard-usable and readable in both themes. Screenshots in the PR help.

## Ground rules

Use made-up resumes everywhere. Don't add tracking or anything that sends resume data off the device. If you use an AI coding agent, point it at [AGENTS.md](AGENTS.md).
