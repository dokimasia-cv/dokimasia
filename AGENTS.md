# Agent guide

Dokimasia grades, edits and exports resumes entirely in the browser. It's a static Next.js export on GitHub Pages (https://dokimasia.cc) plus an optional Cloudflare Worker. Read this before changing anything.

## Hard rules

- **Resumes never leave the browser.** No analytics, no uploads, no third-party scripts. The only network calls are the site itself, the public GitHub API and the optional Worker. If a change needs a server, stop and ask.
- **No real resume text in the repo.** Tests and fixtures use made-up people. `fixtures/private/` is gitignored for local samples; never commit from it.
- **Never commit Worker URLs, Turnstile site keys, KV ids or Cloudflare account ids.** They live in `.env.local`, `worker/wrangler*.toml` (gitignored) and repository variables.
- **Few dependencies.** Write it in-house unless that's unreasonable. Explain any new package in the PR.
- **Rule weights need evidence.** See "Grading" below.

## Commands

```sh
bun install
bun dev                       # http://localhost:3000
bun run test                  # all tests (Vitest, Bun runtime)
bun run check                 # Biome lint + format
bunx next typegen && bunx tsc --noEmit
bun run build                 # static export to out/, then scripts/build/postbuild.ts
```

CI (`.github/workflows/ci.yml`) runs all of these plus `bun audit`. Run the full set once before you push, not after every edit.

## Map

| Path                         | What's there                                                                                                                                                                                                               |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/`                   | Pages, under `[locale]/`. The root page redirects to `/en/`. `app.tsx` is the main grader UI, `oa/` is assessment practice, `sources/` lists studies, and `privacy/`, `terms/` and `api/` render `content/<locale>/*.mdx`. |
| `messages/en/`               | Every piece of UI text, one JSON file per namespace. See "Text" below and TRANSLATING.md.                                                                                                                                  |
| `lexicon/`                   | Per-language word lists the parser and grader read (headings, months, verbs). Loaded by `src/lib/lang/`.                                                                                                                   |
| `src/lib/lang/`              | Language detection, accent folding (`fold`, `foldSame`) and `wordsFor(lang)`. Use these instead of writing word lists in code.                                                                                             |
| `src/lib/parse/`             | PDF and text to JSON Resume, including layout facts (columns, header text, images).                                                                                                                                        |
| `src/lib/grade/`             | The grader. `rules/*.ts` hold the rules, `weights.ts` every point value, `region.ts` per-country norms.                                                                                                                    |
| `src/lib/edit/`, `render/`   | Automatic fixes, and export to Markdown and PDF.                                                                                                                                                                           |
| `src/lib/store/`             | IndexedDB storage. `guard.ts` cleans anything read from a file or from storage.                                                                                                                                            |
| `src/lib/jobs/`              | Job listing parsing and resume-to-job matching.                                                                                                                                                                            |
| `src/data/studies.json`      | Peer-reviewed studies and the rule ids each one backs.                                                                                                                                                                     |
| `src/cli/grade.ts`           | The grader as a CLI; `scripts/export/plugin.ts` bundles it into the skills repo.                                                                                                                                           |
| `worker/`                    | Optional Cloudflare Worker: portfolio check (`scan.ts`) and AI review (`index.ts`), TypeScript that imports shared code from `src/lib` by relative path (wrangler bundles it).                                             |
| `scripts/build/postbuild.ts` | Writes the per-page CSP meta tag and stamps the service worker. Don't add inline scripts without checking it.                                                                                                              |

## Grading

A rule is `rule(meta, run)` in `src/lib/grade/rules/`. `meta` has an `id`, the score it feeds (`ats`, `professionalism`, `personality`, `hirability`, `larp` or `flag`), a `title`, a plain-language `why`, and an optional `source`. Points come only from `W` in `weights.ts`; never hard-code a number in a rule.

To change a weight, add or update the study in `src/data/studies.json` (DOI required, `rules` lists the ids it backs) and say in the PR which population it studied. Most hiring research covers entry-level clerical and sales jobs, not software roles, so note that when it applies. `tests/unit/data/studies.test.ts` checks every study has a DOI and names real rules.

When grading output changes, run the samples in `fixtures/private/samples` (if you have them) with `bun scripts/dump.ts -t summary <pdf>...` before and after, and report the difference.

## Text

Pages are static: every page calls `setRequestLocale`. Text comes from `messages/en/<namespace>.json`, never inline. Server code uses `getTranslations({ locale, namespace })`, client components use `useT` from `@/i18n/client`, and library code returns `msg()` references. Link with `Link` from `@/i18n/navigation`, not `next/link`. `bun run i18n -- --strict` fails on inline text.

Grammar rules (passive, tense, spelling and the rest) are English-only and marked `english` in the rule registry. A rule that reads word lists names them in `words`, and the grader skips it when the resume's language has none.

## Style

- TypeScript strict, functional React components, Tailwind classes.
- Where code goes, by role:
  - `src/app/`: routes only, under `[locale]/`. Metadata files (icon, share image, sitemap, robots, llms.txt) stay at the root. Reading pages sit in `(articles)`, tool pages in `(tools)`; each group has one layout.
  - `src/components/ui/`: primitives (buttons, fields, tabs, panel, confirm, lists, icon). Import from `@/components/ui`.
  - `src/components/layout/`: header, footer, page shells, MDX element styles.
  - `src/components/features/<area>/`: one folder per feature (workspace, grade, editor, job, letter, review, portfolio, compare, oa, behavioral, share, home).
  - `src/hooks/`: React hooks used by more than one feature.
  - `src/const/`: constants and copy lists (site, nav, features, workspace tabs).
  - `src/lib/<feature>/`: logic with no React. `src/lib/utils/`: small pure helpers used across features (`cx`, `clamp`, `plural`, coercers, `escapeRegExp`, localStorage).
- Before writing a helper, look in `src/lib/utils/` and `src/components/ui/`. Never copy one into a second file.
- Icons are SVG files in `public/icons/`, drawn with `<Icon name>` (a CSS mask). No inline SVG, no icon library.
- Comments say why, not what. Keep them short.
- Test behaviour that can break: grading, parsing, guards, fixes. Don't test markup or styling.
- Scripts by role: `scripts/build/` runs inside `bun run build`, `scripts/data/` refreshes the committed data (`scripts/data/cache/` holds its intermediates), `scripts/export/` writes into the sibling repos (skills plugin, org banner), `scripts/lib/` is shared by the scripts. Dev tools sit at the top: `dump.ts` (`bun run dump -t <kind> <pdf>`), `render.tsx`, `bench.ts`.
- Tests live in `tests/`: `tests/unit/` mirrors `src/` (`src/lib/grade/rules.ts` is tested in `tests/unit/lib/grade/rules.test.ts`), `tests/worker/` and `tests/scripts/` cover those folders. Import source through `@/`. `bun run test -- --project unit` runs one project.
- User-facing text is plain and specific. No em dashes, no marketing words.

## Next.js

This is Next 16 with `output: "export"`. Its APIs differ from older versions, so read the matching guide in `node_modules/next/dist/docs/` before using one. Anything needing a server at request time (route handlers that aren't static, middleware, server actions) won't work here.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
