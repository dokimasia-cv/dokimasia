// OfferReady proxy: fetches one public portfolio page and returns facts about
// it as JSON. Never returns the page itself. Rate limited per IP, cached per URL.

import { review } from "./review.js";

// Comma-separated ALLOWED_ORIGINS var, e.g. "https://you.github.io,http://localhost:3000".
let ORIGINS = [];
const MAX_BYTES = 1_000_000;
const TIMEOUT_MS = 5000;
const MAX_REDIRECTS = 3;

function cors(origin) {
  return {
    "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : "null",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    Vary: "Origin",
  };
}

function json(body, status, origin, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...cors(origin), ...extra },
  });
}

// Blocks non-http schemes, credentials, odd ports, IP literals in private
// ranges and internal hostnames.
export function safeUrl(raw) {
  let u;
  try {
    u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return null;
  }
  if (!["http:", "https:"].includes(u.protocol)) return null;
  if (u.username || u.password) return null;
  if (u.port && !["80", "443"].includes(u.port)) return null;
  const h = u.hostname.toLowerCase();
  if (!h.includes(".") || /\.(local|internal|localhost|lan|home|corp)$/.test(h) || h === "localhost") return null;
  if (/^\[/.test(h) || /^[\d.]+$/.test(h)) return null; // no IP literals at all
  return u;
}

export async function extract(res) {
  const f = {
    title: "",
    description: "",
    lang: "",
    viewport: false,
    canonical: "",
    og: {},
    h1: [],
    h2: [],
    images: 0,
    imagesNoAlt: 0,
    scripts: 0,
    links: [],
  };
  let heading = null;
  let inTitle = false;
  const rw = new HTMLRewriter()
    .on("html", { element: (e) => { f.lang = e.getAttribute("lang") ?? ""; } })
    .on("title", {
      element: (e) => {
        inTitle = true;
        e.onEndTag(() => { inTitle = false; });
      },
      text: (t) => { if (inTitle) f.title += t.text; },
    })
    .on("meta", {
      element: (e) => {
        const name = (e.getAttribute("name") ?? e.getAttribute("property") ?? "").toLowerCase();
        const content = e.getAttribute("content") ?? "";
        if (name === "description") f.description = content;
        if (name === "viewport") f.viewport = true;
        if (name.startsWith("og:")) f.og[name.slice(3)] = content;
      },
    })
    .on("link[rel=canonical]", { element: (e) => { f.canonical = e.getAttribute("href") ?? ""; } })
    .on("h1, h2", {
      element: (e) => {
        const list = e.tagName === "h1" ? f.h1 : f.h2;
        list.push("");
        heading = list;
        e.onEndTag(() => { heading = null; });
      },
      text: (t) => { if (heading) heading[heading.length - 1] += t.text; },
    })
    .on("img", {
      element: (e) => {
        f.images++;
        if (!e.hasAttribute("alt")) f.imagesNoAlt++;
      },
    })
    .on("script", { element: () => { f.scripts++; } })
    .on("a[href]", {
      element: (e) => {
        if (f.links.length < 200) f.links.push(e.getAttribute("href"));
      },
    });

  // Read at most MAX_BYTES through the rewriter.
  let bytes = 0;
  const reader = rw.transform(res).body.getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > MAX_BYTES) {
      await reader.cancel();
      break;
    }
  }
  const tidy = (s) => s.replace(/\s+/g, " ").trim().slice(0, 200);
  f.title = tidy(f.title);
  f.h1 = f.h1.map(tidy).filter(Boolean).slice(0, 5);
  f.h2 = f.h2.map(tidy).filter(Boolean).slice(0, 20);
  f.bytes = bytes;
  f.truncated = bytes > MAX_BYTES;
  return f;
}

async function fetchPage(start) {
  let url = start;
  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    const t0 = Date.now();
    const res = await fetch(url.toString(), {
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "User-Agent": "OfferReadyBot/0.1 (+https://github.com/offerready/offerready)", Accept: "text/html" },
    });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      const next = safeUrl(new URL(res.headers.get("location"), url).toString());
      if (!next) return { error: "redirect to a blocked address" };
      url = next;
      continue;
    }
    const type = res.headers.get("content-type") ?? "";
    if (!/text\/html|application\/xhtml/.test(type)) return { error: `not an HTML page (${type || "no content type"})`, status: res.status };
    const facts = await extract(res);
    return { url: url.toString(), status: res.status, ms: Date.now() - t0, https: url.protocol === "https:", redirects: i, ...facts };
  }
  return { error: "too many redirects" };
}

export default {
  async fetch(req, env, ctx) {
    ORIGINS = String(env.ALLOWED_ORIGINS ?? "").split(",").map((o) => o.trim()).filter(Boolean);
    const origin = req.headers.get("Origin") ?? "";
    if (req.method === "OPTIONS") return new Response(null, { headers: cors(origin) });
    const { pathname, searchParams } = new URL(req.url);
    if (!ORIGINS.includes(origin)) return json({ error: "origin not allowed" }, 403, origin);
    const ip = req.headers.get("CF-Connecting-IP") ?? "unknown";
    if (req.method === "POST" && pathname === "/review") {
      try {
        const { status, body } = await review(req, env, ip);
        return json(body, status, origin);
      } catch {
        return json({ error: "review failed, try again" }, 502, origin);
      }
    }
    if (req.method !== "GET" || pathname !== "/portfolio") return json({ error: "not found" }, 404, origin);

    const target = safeUrl(searchParams.get("url") ?? "");
    if (!target) return json({ error: "give a public http(s) address" }, 400, origin);

    const cacheKey = new Request(`https://cache.offerready/portfolio?u=${encodeURIComponent(target.toString())}`);
    const hit = await caches.default.match(cacheKey);
    if (hit) return json(await hit.json(), 200, origin, { "X-Cache": "hit" });

    if (env.LIMIT) {
      const { success } = await env.LIMIT.limit({ key: ip });
      if (!success) return json({ error: "slow down: 10 checks a minute" }, 429, origin);
    }

    let body;
    try {
      body = await fetchPage(target);
    } catch (e) {
      body = { error: e?.name === "TimeoutError" ? "site took longer than 5 s" : "could not reach the site" };
    }
    if (!body.error) {
      ctx.waitUntil(caches.default.put(cacheKey, new Response(JSON.stringify(body), { headers: { "Cache-Control": "max-age=3600" } })));
    }
    return json(body, body.error ? 502 : 200, origin);
  },
};
