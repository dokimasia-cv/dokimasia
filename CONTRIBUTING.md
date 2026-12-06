# Contributing to Dokimasia

Thanks for taking a look. The [org-wide guidelines](https://github.com/dokimasia-cv/.github/blob/main/CONTRIBUTING.md) apply; this file covers this repo.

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
bun scripts/dump-pdf.ts resume.pdf          # raw text items
bun scripts/dump-pdf.ts resume.pdf lines    # parsed lines with size, bold and cells
bun scripts/dump-pdf.ts resume.pdf resume   # the JSON Resume it becomes
bun scripts/dump-pdf.ts resume.pdf grade    # the full grade
bun scripts/dump-pdf.ts resume.pdf summary  # one line: scores and what was parsed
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
- **A new rule:** put it in the right file under `src/lib/grade/rules/`, add its points to `weights.ts`, write a `why` a job seeker would understand, and add a test that it fires and one that it doesn't.
- **A weight change:** link the study. Add it to `src/data/studies.json` with its DOI and the rule ids it backs. It shows up on the sources page automatically.
- **A new region:** add it to `src/lib/grade/region.ts` with a source for each norm (photo, page length, date format, personal data).
- **UI:** keep it keyboard-usable and readable in both themes. Screenshots in the PR help.

## Ground rules

Use made-up resumes everywhere. Don't add tracking or anything that sends resume data off the device. If you use an AI coding agent, point it at [AGENTS.md](AGENTS.md).
