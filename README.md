# Dokimasia

Grade your resume in the browser. Nothing leaves your machine.

The name comes from Athens, where every candidate for public office had to pass a *dokimasia*, a public check of fitness for the post, before taking it up.

**[dokimasia.cc](https://dokimasia.cc/)**

Drop in a PDF or a [JSON Resume](https://jsonresume.org/schema) file and you get five scores back: ATS, professionalism, personality, hirability and LARP (how inflated it reads). Each finding names the rule that fired and why. When a peer-reviewed study backs a rule's weight, the rule links to it on the [sources page](https://dokimasia.cc/sources/).

No account. Your resume is saved in IndexedDB on your own device and stays there.

## What it does

- Reads a PDF or a LinkedIn export into JSON Resume and notes layout problems: columns, text in the header, images, scanned pages.
- Reads resumes in English, Spanish, French, German, Portuguese, Italian and Dutch. Grammar checks run on English only; the page says which checks it skipped.
- Grades it against 92 rules. The rules adjust for 15 regions (US, UK, the DACH countries, Japan, India and more), resume or CV, and career stage.
- Lets you edit with a live PDF preview, then export to JSON, Markdown or PDF.
- Has a timed practice room for online assessments.
- Optionally checks your portfolio site and gives an AI review. Both need a small Cloudflare Worker, see [`worker/`](worker/README.md). Without it they show "not set up" and the rest still works.

## Where the weights come from

Every point value lives in `src/lib/grade/weights.ts`. `src/data/studies.json` holds 55 studies, each checked by DOI, and the rules each one backs. Most are resume audit studies of entry-level clerical, sales and graduate jobs. None tested software roles, so read the weights as a reasoned guess, not a measurement.

## Development

```sh
bun install
bun dev        # http://localhost:3000
bun run test
bun run build  # static export to out/
```

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a PR. To translate the site or teach it a new resume language, see [TRANSLATING.md](TRANSLATING.md).

## Claude Code plugin

[dokimasia-cv/skills](https://github.com/dokimasia-cv/skills) runs the same grader inside Claude Code to review, tailor and rewrite a resume.

## JSON Resume

Dokimasia reads, edits and exports resumes in the [JSON Resume](https://jsonresume.org/schema) format. A PDF is read into the same shape. It uses the schema's main sections (basics, work, education, projects, skills and the rest), so an exported file opens in JSON Resume's themes and tools. Dokimasia keeps its own settings under `meta.dokimasia`.

The job tab also opens and saves files in JSON Resume's [job schema](https://github.com/jsonresume/jsonresume.org/blob/master/packages/schema/job-schema.json), and its company data follows their [company schema](https://github.com/jsonresume/jsonresume.org/blob/master/packages/schema/company-schema.json). Each group of rules links to the matching [JSON Resume writing guides](https://jsonresume.org/guides).

The schemas and guides are the work of the [JSON Resume project](https://github.com/jsonresume) and its contributors, under the MIT license. Dokimasia is not affiliated with it.

Company facts (size, headquarters, industry, founding year, S&P 500 membership) come from [Wikidata](https://www.wikidata.org), released under CC0. Company stacks are counted from each company's own public job posts.

## Activity

![Repository activity](https://repobeats.axiom.co/api/embed/3eef03a533c3f864d9632ec58c4e670f7bee8b01.svg)

## License

MIT
