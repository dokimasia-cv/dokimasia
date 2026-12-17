/**
 * @file scripts/pseudo.ts
 * @desc Lists plain English left on pages rendered in the en-XA pseudo-locale. Run `bun dev`
 *       first, then `bun scripts/pseudo.ts [base-url]`. Every message in en-XA is accented, so
 *       a plain ASCII word in the server HTML is text that skipped the message files. Only the
 *       server-rendered HTML is read: text drawn after hydration needs a look in the browser.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { decodeEntities } from "../src/lib/utils/html";

const BASE = process.argv[2] ?? "http://localhost:3000";

/** One page per template. Privacy, terms and the API docs are whole MDX files per locale and
 *  fall back to English, so they are left out. */
const PAGES = [
  "/",
  "/oa/",
  "/oa/grid-rovers/",
  "/behavioral/",
  "/view/",
  "/rules/",
  "/sources/",
  "/certs/",
  "/ats/",
];

/** Names and terms that stay as they are in every language. */
const KEEP = new Set(
  "dokimasia github mit pdf ats json api url linkedin docx html css oa star cv faq ai".split(" "),
);

let total = 0;
for (const page of PAGES) {
  const res = await fetch(`${BASE}/en-XA${page}`);
  if (!res.ok) {
    console.log(`${page}: HTTP ${res.status}`);
    continue;
  }
  const html = await res.text();
  const body = html.slice(html.indexOf("<body"));
  const text = decodeEntities(
    body
      .replace(/<script\b[^>]*>[\s\S]*?<\/script[^>]*>/gi, " ")
      .replace(/<style\b[^>]*>[\s\S]*?<\/style[^>]*>/gi, " ")
      .replace(/<code\b[^>]*>[\s\S]*?<\/code[^>]*>/gi, " ")
      .replace(/<pre\b[^>]*>[\s\S]*?<\/pre[^>]*>/gi, " ")
      .replace(/<[^>]+>/g, "\n"),
  );
  const runs = new Set<string>();
  for (const line of text.split("\n")) {
    const plain = line.replace(/\[[^\]]*\]/g, " ").trim();
    const words = plain.match(/\b[A-Za-z]{3,}\b/g)?.filter((w) => !KEEP.has(w.toLowerCase()));
    if (words?.length) runs.add(plain.slice(0, 80));
  }
  total += runs.size;
  console.log(`${page}: ${runs.size} untranslated`);
  if (process.argv.includes("--list")) for (const r of runs) console.log(`  ${r}`);
}
console.log(`${total} untranslated text runs`);
