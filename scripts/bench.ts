/**
 * @file scripts/bench.ts
 * @desc Benchmarks the site: build time, bundle size per route, Lighthouse scores and
 *       Web Vitals (mobile and desktop), and the test suite.
 *       Usage: bun scripts/bench.ts [--baseline] [--runs N] [--skip-build] [--only build|bundle|lighthouse|tests].
 *       A full run is compared to bench/baseline.json, and --baseline saves the result as the
 *       new baseline. Lighthouse runs 3 times per route and preset by default, and
 *       --skip-build reuses the existing out/ folder.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";

/** Folder of the static export. */
const OUT = "out";

/** Pages to measure: one per page template. Keys stay locale-free so results compare with older runs. */
const ROUTES = [
  "/",
  "/ats/",
  "/behavioral/",
  "/certs/",
  "/oa/",
  "/oa/grid-rovers/",
  "/rules/",
  "/sources/",
  "/privacy/",
  "/view/",
] as const;

/** Pages are served under the default locale since phase 6. */
const LOCALE = "/en";

/** Lighthouse device presets. */
const PRESETS = ["mobile", "desktop"] as const;

type Preset = (typeof PRESETS)[number];

/** Size of one asset, raw and gzip, in bytes. */
type Size = { raw: number; gzip: number };

/** Lighthouse result for one route and preset (medians). */
type LighthouseResult = {
  scores: { performance: number; accessibility: number; bestPractices: number; seo: number };
  metrics: { fcp: number; lcp: number; tbt: number; cls: number; si: number };
  failingA11y: string[];
};

/** The parts of a Lighthouse JSON report the bench reads. */
type LighthouseReport = {
  categories: Record<string, { score: number; auditRefs: { id: string }[] }>;
  audits: Record<string, { id: string; score: number | null; numericValue: number }>;
};

/** Everything one bench run records. */
type BenchResult = {
  date: string;
  commit: string;
  build?: { seconds: number };
  bundle?: {
    routes: Record<string, { js: Size; css: Size }>;
    totals: { js: Size; css: Size; out: number };
  };
  lighthouse?: Record<string, Record<Preset, LighthouseResult>>;
  tests?: { pass: number; fail: number; seconds: number };
};

const { values: args } = parseArgs({
  options: {
    baseline: { type: "boolean", default: false },
    runs: { type: "string", default: "3" },
    "skip-build": { type: "boolean", default: false },
    only: { type: "string" },
  },
});

/**
 * Whether a section should run, given `--only`.
 * @param section - section name
 * @returns true when no `--only` was given or it names this section
 */
const wants = (section: string): boolean => !args.only || args.only === section;

/**
 * Run a command and return its output and wall time.
 * @param cmd - command and arguments
 * @param env - extra environment variables
 * @returns stdout, stderr, exit code and seconds taken
 */
const run = (cmd: string[], env: Record<string, string> = {}) => {
  const start = performance.now();
  const proc = Bun.spawnSync(cmd, {
    env: { ...process.env, ...env },
    stdout: "pipe",
    stderr: "pipe",
  });
  return {
    out: proc.stdout.toString(),
    err: proc.stderr.toString(),
    code: proc.exitCode,
    seconds: (performance.now() - start) / 1000,
  };
};

/**
 * Median of a list of numbers.
 * @param xs - values
 * @returns the middle value (mean of the two middle values for even counts)
 */
const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/**
 * Raw and gzip size of a file in out/.
 * @param path - path relative to out/
 * @returns sizes in bytes
 */
const sizeOf = (path: string): Size => {
  const buf = readFileSync(join(OUT, path));
  return { raw: buf.length, gzip: Bun.gzipSync(buf).length };
};

/**
 * Sum a list of sizes.
 * @param sizes - sizes to add
 * @returns the total
 */
const sum = (sizes: Size[]): Size =>
  sizes.reduce((a, b) => ({ raw: a.raw + b.raw, gzip: a.gzip + b.gzip }), { raw: 0, gzip: 0 });

/**
 * Every file under a folder, recursively.
 * @param dir - folder to walk
 * @returns file paths
 */
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

/**
 * Time a clean production build.
 * @returns build seconds
 */
const benchBuild = () => {
  rmSync(".next", { recursive: true, force: true });
  rmSync(OUT, { recursive: true, force: true });
  const r = run(["bun", "run", "build"]);
  if (r.code !== 0) throw new Error(`build failed\n${r.err}`);
  return { seconds: Math.round(r.seconds * 10) / 10 };
};

/**
 * JS and CSS each route's HTML loads, plus totals for out/.
 * @returns per-route and total sizes
 */
const benchBundle = (): NonNullable<BenchResult["bundle"]> => {
  const routes: Record<string, { js: Size; css: Size }> = {};
  for (const route of ROUTES) {
    const html = readFileSync(join(OUT, LOCALE, route, "index.html"), "utf8");
    const assets = [
      ...new Set(
        [...html.matchAll(/(?:src|href)="[^"]*?(\/_next\/static\/[^"?]+)/g)].map((m) => m[1]),
      ),
    ];
    routes[route] = {
      js: sum(assets.filter((a) => a.endsWith(".js")).map(sizeOf)),
      css: sum(assets.filter((a) => a.endsWith(".css")).map(sizeOf)),
    };
  }
  const files = walk(OUT).map((f) => f.slice(OUT.length + 1));
  return {
    routes,
    totals: {
      js: sum(files.filter((f) => f.endsWith(".js")).map(sizeOf)),
      css: sum(files.filter((f) => f.endsWith(".css")).map(sizeOf)),
      out: files.reduce((n, f) => n + statSync(join(OUT, f)).size, 0),
    },
  };
};

/**
 * Serve out/ the way GitHub Pages does (folder paths resolve to index.html).
 * @returns the running server
 */
const serve = () =>
  Bun.serve({
    port: 0,
    fetch: (req) => {
      let path = decodeURIComponent(new URL(req.url).pathname);
      if (path.endsWith("/")) path += "index.html";
      const file = Bun.file(join(OUT, path));
      return file.size
        ? new Response(file)
        : new Response(Bun.file(join(OUT, "404.html")), { status: 404 });
    },
  });

/**
 * One Lighthouse run.
 * @param url - page URL
 * @param preset - device preset
 * @returns the parsed Lighthouse report
 */
const lighthouseOnce = async (url: string, preset: Preset): Promise<LighthouseReport> => {
  const file = join(".bench-tmp", `lh-${Date.now()}.json`);
  // Async spawn: a sync spawn would block the local server Lighthouse is loading.
  const proc = Bun.spawn(
    [
      "bunx",
      "lighthouse@12",
      url,
      "--output=json",
      `--output-path=${file}`,
      "--quiet",
      "--chrome-flags=--headless=new",
      "--only-categories=performance,accessibility,best-practices,seo",
      ...(preset === "desktop" ? ["--preset=desktop"] : []),
    ],
    { stdout: "pipe", stderr: "pipe" },
  );
  if ((await proc.exited) !== 0)
    throw new Error(`lighthouse failed on ${url}\n${await new Response(proc.stderr).text()}`);
  const report = JSON.parse(readFileSync(file, "utf8"));
  rmSync(file);
  return report;
};

/**
 * Lighthouse medians for every route and preset.
 * @param runs - runs per route and preset
 * @returns results keyed by route, then preset
 */
const benchLighthouse = async (runs: number): Promise<NonNullable<BenchResult["lighthouse"]>> => {
  mkdirSync(".bench-tmp", { recursive: true });
  const server = serve();
  const out: NonNullable<BenchResult["lighthouse"]> = {};
  try {
    for (const route of ROUTES) {
      out[route] = {} as Record<Preset, LighthouseResult>;
      for (const preset of PRESETS) {
        const reports: LighthouseReport[] = [];
        for (let i = 0; i < runs; i++)
          reports.push(await lighthouseOnce(`${server.url.origin}${LOCALE}${route}`, preset));
        const cat = (id: string) =>
          Math.round(median(reports.map((r) => r.categories[id].score * 100)));
        const audit = (id: string) => median(reports.map((r) => r.audits[id].numericValue));
        const a11y = reports[0].categories.accessibility.auditRefs
          .map((ref) => reports[0].audits[ref.id])
          .filter((a) => a.score !== null && a.score < 1)
          .map((a) => a.id);
        out[route][preset] = {
          scores: {
            performance: cat("performance"),
            accessibility: cat("accessibility"),
            bestPractices: cat("best-practices"),
            seo: cat("seo"),
          },
          metrics: {
            fcp: Math.round(audit("first-contentful-paint")),
            lcp: Math.round(audit("largest-contentful-paint")),
            tbt: Math.round(audit("total-blocking-time")),
            cls: Math.round(audit("cumulative-layout-shift") * 1000) / 1000,
            si: Math.round(audit("speed-index")),
          },
          failingA11y: a11y,
        };
        console.log(`  ${route} ${preset}: perf ${out[route][preset].scores.performance}`);
      }
    }
  } finally {
    server.stop(true);
    rmSync(".bench-tmp", { recursive: true, force: true });
  }
  return out;
};

/**
 * Run the test suite and count results.
 * @returns pass and fail counts and seconds
 */
const benchTests = () => {
  const r = run(["bun", "run", "test"]);
  const text = r.out + r.err;
  // Vitest summary line: "Tests  2 failed | 295 passed (297)".
  const line = text.match(/Tests\s+(.*)\(\d+\)/)?.[1] ?? "";
  const count = (word: string) => Number(line.match(new RegExp(`(\\d+) ${word}`))?.[1] ?? 0);
  return { pass: count("passed"), fail: count("failed"), seconds: Math.round(r.seconds * 10) / 10 };
};

/**
 * Format a change from the baseline.
 * @param now - current value
 * @param base - baseline value, if any
 * @returns e.g. "+1.2" or "" when there is no baseline
 */
const delta = (now: number, base?: number): string => {
  if (base === undefined) return "";
  const d = Math.round((now - base) * 1000) / 1000;
  return d === 0 ? " (=)" : ` (${d > 0 ? "+" : ""}${d})`;
};

/**
 * Print a summary, with changes from the baseline.
 * @param r - this run
 * @param b - baseline run, if any
 */
const report = (r: BenchResult, b?: BenchResult) => {
  const kb = (n: number) => Math.round(n / 102.4) / 10;
  if (r.build)
    console.log(`\nbuild: ${r.build.seconds}s${delta(r.build.seconds, b?.build?.seconds)}`);
  if (r.tests)
    console.log(`tests: ${r.tests.pass} pass, ${r.tests.fail} fail, ${r.tests.seconds}s`);
  if (r.bundle) {
    const t = r.bundle.totals;
    console.log(
      `\nout/: ${kb(t.out)} KB, all JS ${kb(t.js.gzip)} KB gz${delta(kb(t.js.gzip), b?.bundle && kb(b.bundle.totals.js.gzip))}`,
    );
    console.log("route                   JS gz KB   CSS gz KB");
    for (const [route, s] of Object.entries(r.bundle.routes)) {
      const bs = b?.bundle?.routes[route];
      console.log(
        `${route.padEnd(22)} ${`${kb(s.js.gzip)}${delta(kb(s.js.gzip), bs && kb(bs.js.gzip))}`.padEnd(10)} ${kb(s.css.gzip)}`,
      );
    }
  }
  if (r.lighthouse) {
    console.log("\nroute            preset   perf a11y bp seo   FCP    LCP    TBT   CLS");
    for (const [route, presets] of Object.entries(r.lighthouse)) {
      for (const [preset, l] of Object.entries(presets)) {
        const bl = b?.lighthouse?.[route]?.[preset as Preset];
        const s = l.scores;
        const m = l.metrics;
        console.log(
          `${route.padEnd(16)} ${preset.padEnd(8)} ${String(s.performance).padStart(4)} ${String(s.accessibility).padStart(4)} ${String(s.bestPractices).padStart(3)} ${String(s.seo).padStart(3)}  ${String(m.fcp).padStart(5)}${delta(m.fcp, bl?.metrics.fcp)} ${String(m.lcp).padStart(5)} ${String(m.tbt).padStart(5)} ${m.cls}`,
        );
      }
    }
  }
};

/** Run the selected sections, save results, print the summary. */
const main = async () => {
  const commit = run(["git", "rev-parse", "--short", "HEAD"]).out.trim();
  const result: BenchResult = { date: new Date().toISOString(), commit };

  if (wants("build") && !args["skip-build"]) {
    console.log("build...");
    result.build = benchBuild();
  }
  if (!existsSync(OUT)) throw new Error("no out/ folder: run without --skip-build");
  if (wants("bundle")) result.bundle = benchBundle();
  if (wants("lighthouse")) {
    console.log("lighthouse...");
    result.lighthouse = await benchLighthouse(Number(args.runs));
  }
  if (wants("tests")) {
    console.log("tests...");
    result.tests = benchTests();
  }

  mkdirSync("bench/results", { recursive: true });
  const name = `bench/results/${result.date.slice(0, 10)}-${commit}.json`;
  writeFileSync(name, `${JSON.stringify(result, null, "\t")}\n`);
  const baseFile = "bench/baseline.json";
  const baseline = existsSync(baseFile)
    ? (JSON.parse(readFileSync(baseFile, "utf8")) as BenchResult)
    : undefined;
  if (args.baseline) writeFileSync(baseFile, `${JSON.stringify(result, null, "\t")}\n`);
  report(result, args.baseline ? undefined : baseline);
  console.log(`\nsaved ${name}${args.baseline ? " and bench/baseline.json" : ""}`);
};

await main();
