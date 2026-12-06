/**
 * @file scripts/build/postbuild.ts
 * @desc Runs after `next build` on the static export in out/. Writes a
 *       Content-Security-Policy meta tag into every page, stamps out/sw.js with this
 *       build's version and file lists, and writes a redirect page at each pre-locale
 *       address. A meta policy cannot set frame-ancestors, report-uri or sandbox; a host
 *       that can send headers should send the same policy plus those (see SECURITY.md).
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";
import { routing } from "../../src/i18n/routing";

const OUT = process.argv[2] ?? "out";
const TURNSTILE = "https://challenges.cloudflare.com";

/**
 * Base64 SHA-256 digest of some content, the form CSP hash sources use.
 * @param text - content to hash
 * @returns the digest
 */
const sha = (text: string | Buffer) => createHash("sha256").update(text).digest("base64");
/**
 * List every file under a directory, recursing into subdirectories.
 * @param dir - directory to walk
 * @returns file paths, each starting with dir
 */
const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
/**
 * Collect the bodies of a page's inline script or style tags. Tags with a src are skipped, and so is JSON-LD, which is data that never executes and needs no script-src hash.
 * @param html - the page's HTML
 * @param tag - which kind of tag to collect
 * @returns the non-empty tag bodies
 */
const inline = (html: string, tag: "script" | "style") =>
  [
    ...html.matchAll(
      new RegExp(
        `<${tag}(?![^>]*\\ssrc=)(?![^>]*\\stype="application/ld\\+json")[^>]*>([\\s\\S]*?)</${tag}>`,
        "g",
      ),
    ),
  ]
    .map((m) => m[1])
    .filter(Boolean);
/**
 * Turn inline code into a deduplicated, space-separated list of CSP hash sources.
 * @param parts - inline script or style bodies
 * @returns sources like 'sha256-...' joined by spaces
 */
const hashes = (parts: string[]) => [...new Set(parts.map((p) => `'sha256-${sha(p)}'`))].join(" ");

/**
 * Reduce the configured Worker URL to its origin for the CSP. The Worker is whatever this build was configured with, nothing is hardcoded. With no usable Worker the page may only talk to itself and the GitHub API.
 * @param value - the Worker URL from the build environment, if any
 * @returns the origin when it is https or localhost, otherwise an empty string
 */
export const proxyOrigin = (value: string | undefined): string => {
  try {
    const u = new URL(value ?? "");
    return u.protocol === "https:" || u.hostname === "localhost" ? u.origin : "";
  } catch {
    return "";
  }
};

/**
 * A page that sends an old address on to its new one. The script keeps the
 * query and hash (a shared resume lives in the hash); the refresh is for
 * browsers without JavaScript.
 * @param target - new address, base path included
 */
export const redirectPage = (target: string): string => {
  const to = JSON.stringify(target);
  return `<!DOCTYPE html><html lang="en"><head><meta charSet="utf-8"/><script>location.replace(${to}+location.search+location.hash)</script><meta http-equiv="refresh" content="0;url=${target}"/><meta name="robots" content="noindex"/></head><body><a href="${target}">${target}</a></body></html>`;
};

/**
 * Build the Content-Security-Policy for one page. Inline scripts and styles are allowed only by the SHA-256 of their contents, and the Worker and Turnstile origins are added only when both are configured.
 * @param html - the page's HTML, scanned for inline scripts and styles
 * @param env - the Worker URL and Turnstile site key this build was configured with
 * @returns the policy string for the meta tag's content attribute
 */
export const policy = (html: string, env: { proxy?: string; sitekey?: string }): string => {
  const proxy = proxyOrigin(env.proxy);
  const turnstile = proxy && env.sitekey ? ` ${TURNSTILE}` : "";
  return [
    "default-src 'none'",
    // 'wasm-unsafe-eval' is for the PDF export's layout engine (yoga, WebAssembly). No eval, no inline beyond the hashes.
    `script-src 'self' 'wasm-unsafe-eval' ${hashes(inline(html, "script"))}${turnstile}`.replace(
      /\s+/g,
      " ",
    ),
    `style-src-elem 'self' ${hashes(inline(html, "style"))}`.trim(),
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    // data: is yoga loading its own embedded WebAssembly through fetch(); it reaches no network.
    `connect-src 'self' data: https://api.github.com${proxy ? ` ${proxy}` : ""}`,
    "worker-src 'self'",
    `frame-src blob:${turnstile}`,
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");
};

if (import.meta.main) {
  // Run with NODE_ENV=production so Bun reads the same .env files as `next build`.
  const env = {
    proxy: process.env.NEXT_PUBLIC_PROXY_URL,
    sitekey: process.env.NEXT_PUBLIC_TURNSTILE_SITEKEY,
  };
  // Pages serves files by extension; the generated share image has none.
  if (existsSync(join(OUT, "opengraph-image")))
    renameSync(join(OUT, "opengraph-image"), join(OUT, "opengraph-image.png"));
  // Every page used to live where its default-locale copy now sits, minus the locale.
  const base = process.env.PAGES_BASE_PATH ?? "";
  const LOCALE = routing.defaultLocale;
  const moved = new Set<string>();
  for (const f of walk(join(OUT, LOCALE)).map((f) => relative(join(OUT, LOCALE), f))) {
    if (!f.endsWith("index.html") || f === "index.html") continue;
    const old = join(OUT, f);
    if (existsSync(old)) throw new Error(`${f}: a page already sits at the old address`);
    mkdirSync(dirname(old), { recursive: true });
    writeFileSync(old, redirectPage(`${base}/${LOCALE}/${f.replace(/index\.html$/, "")}`));
    moved.add(f);
  }

  const files = walk(OUT)
    .map((f) => relative(OUT, f))
    .filter((f) => f !== "sw.js")
    .sort();

  const shell = new Set<string>();
  for (const f of files.filter((f) => f.endsWith(".html"))) {
    const path = join(OUT, f);
    const html = readFileSync(path, "utf8")
      .replaceAll("/opengraph-image?", "/opengraph-image.png?")
      .replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/g, "");
    const meta = `<meta http-equiv="Content-Security-Policy" content="${policy(html, env)}"/>`;
    // Right after the charset so the policy is in force before any script tag.
    const at = html.indexOf('<meta charSet="utf-8"/>');
    if (at < 0 || html.slice(0, at).includes("<script"))
      throw new Error(`${f}: no place for the CSP meta before the first script`);
    writeFileSync(path, html.replace('<meta charSet="utf-8"/>', `<meta charSet="utf-8"/>${meta}`));
    // Pages and what they load first are cached up front for offline use.
    if (f === "404.html" || f.startsWith("_not-found") || f.startsWith("404/") || moved.has(f))
      continue;
    shell.add(f.replace(/index\.html$/, ""));
    for (const m of html.matchAll(/(?:src|href)="[^"]*?\/(_next\/static\/[^"?]+)"([^>]*)/g))
      if (!m[2].includes("noModule")) shell.add(m[1]);
  }

  const version = createHash("sha256");
  for (const f of files) version.update(f).update(sha(readFileSync(join(OUT, f))));
  const sw = readFileSync(join(OUT, "sw.js"), "utf8")
    .replace(
      /^const VERSION = .*;$/m,
      `const VERSION = ${JSON.stringify(version.digest("hex").slice(0, 12))};`,
    )
    .replace(/^const SHELL = .*;$/m, `const SHELL = ${JSON.stringify([...shell])};`)
    .replace(
      /^const ASSETS = .*;$/m,
      `const ASSETS = ${JSON.stringify(files.filter((f) => f.startsWith("_next/static/")))};`,
    );
  if (sw.includes('"dev"') || sw.includes("= [];")) throw new Error("sw.js: constants not found");
  writeFileSync(join(OUT, "sw.js"), sw);
  console.log(
    `postbuild: CSP in ${files.filter((f) => f.endsWith(".html")).length} pages (worker: ${proxyOrigin(env.proxy) ? "configured" : "none"}), service worker stamped, ${moved.size} old addresses redirected`,
  );
}
