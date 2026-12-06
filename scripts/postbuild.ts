// Runs after `next build` on the static export in out/:
// 1. Writes a Content-Security-Policy <meta> into every page. A static host
//    such as GitHub Pages cannot send headers, and Next's inline bootstrap
//    scripts differ per page and per build, so each page lists the SHA-256 of
//    its own inline scripts and styles instead of allowing 'unsafe-inline'.
// 2. Stamps out/sw.js with this build's version and file lists.
// A <meta> policy cannot set frame-ancestors, report-uri or sandbox; a host
// that can send headers should send the same policy plus those (SECURITY.md).
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const OUT = process.argv[2] ?? "out";
const TURNSTILE = "https://challenges.cloudflare.com";

const sha = (text: string | Buffer) => createHash("sha256").update(text).digest("base64");
const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
// JSON-LD is data, never executed, so it needs no script-src hash.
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
const hashes = (parts: string[]) => [...new Set(parts.map((p) => `'sha256-${sha(p)}'`))].join(" ");

// The Worker is whatever this build was configured with; nothing is hardcoded.
// With no Worker, the page may only talk to itself and the GitHub API.
export function proxyOrigin(value: string | undefined): string {
  try {
    const u = new URL(value ?? "");
    return u.protocol === "https:" || u.hostname === "localhost" ? u.origin : "";
  } catch {
    return "";
  }
}

export function policy(html: string, env: { proxy?: string; sitekey?: string }): string {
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
}

if (import.meta.main) {
  // Run with NODE_ENV=production so Bun reads the same .env files as `next build`.
  const env = {
    proxy: process.env.NEXT_PUBLIC_PROXY_URL,
    sitekey: process.env.NEXT_PUBLIC_TURNSTILE_SITEKEY,
  };
  // Pages serves files by extension; the generated share image has none.
  if (existsSync(join(OUT, "opengraph-image")))
    renameSync(join(OUT, "opengraph-image"), join(OUT, "opengraph-image.png"));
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
    if (f === "404.html" || f.startsWith("_not-found") || f.startsWith("404/")) continue;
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
    `postbuild: CSP in ${files.filter((f) => f.endsWith(".html")).length} pages (worker: ${proxyOrigin(env.proxy) ? "configured" : "none"}), service worker stamped`,
  );
}
