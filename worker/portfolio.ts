/**
 * @file worker/portfolio.ts
 * @desc Shared by both Worker entrypoints: CORS, the request gate, page-fact
 *       extraction and the GET /portfolio handler. Never returns the page itself.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { OG_KEYS, type SiteFacts } from "../src/lib/portfolio/types";
import { type Ctx, type Env, edgeCache } from "./env";
import { parseOrigins, resolvesPublic, safeUrl } from "./guard";

export { safeUrl };

const MAX_BYTES = 1_000_000;
const TIMEOUT_MS = 5000;
const MAX_REDIRECTS = 3;

const SECURITY = {
  "Cache-Control": "no-store",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
};

/** Facts read from the page body; fetchPage adds the request facts. */
export type PageFacts = Omit<SiteFacts, "url" | "status" | "ms" | "https" | "redirects">;

/** What fetchPage answers: the facts, or why there are none. */
export type PageResult = SiteFacts | { error: string; status?: number };

/** The gate's verdict: a response to send back, or the caller to carry on with. */
export type Gate =
  | { response: Response }
  | { response?: undefined; origin: string; origins: string[]; ip: string };

/**
 * CORS headers.
 * @param origin - only ever one the gate has matched against the allowlist, or ""
 */
export const cors = (origin: string): Record<string, string> => ({
  ...(origin ? { "Access-Control-Allow-Origin": origin } : {}),
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
  Vary: "Origin",
});

/**
 * A JSON response with the security and CORS headers.
 * @param body - value to serialise
 * @param status - HTTP status
 * @param origin - allowed origin, or ""
 * @param extra - more headers
 */
export const json = (
  body: unknown,
  status: number,
  origin: string,
  extra: Record<string, string> = {},
): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...SECURITY,
      ...cors(origin),
      ...extra,
    },
  });

/**
 * Collapses whitespace and caps the length.
 * @param s - any value
 * @param n - longest result
 */
const tidy = (s: unknown, n = 200): string =>
  String(s ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, n);

/**
 * Streams an HTML response through HTMLRewriter and keeps only the facts the
 * portfolio check grades. Reads at most 1 MB and stops at the deadline.
 * @param res - the page's response
 * @param deadline - epoch ms after which reading stops
 */
export const extract = async (res: Response, deadline = Infinity): Promise<PageFacts> => {
  const f: PageFacts = {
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
    bytes: 0,
    truncated: false,
  };
  const og: readonly string[] = OG_KEYS;
  let heading: string[] | null = null;
  let inTitle = false;
  const rw = new HTMLRewriter()
    .on("html", {
      element: (e) => {
        f.lang = e.getAttribute("lang") ?? "";
      },
    })
    .on("title", {
      element: (e) => {
        inTitle = true;
        e.onEndTag(() => {
          inTitle = false;
        });
      },
      text: (t) => {
        if (inTitle && f.title.length < 1000) f.title += t.text;
      },
    })
    .on("meta", {
      element: (e) => {
        const name = (e.getAttribute("name") ?? e.getAttribute("property") ?? "").toLowerCase();
        const content = e.getAttribute("content") ?? "";
        if (name === "description") f.description = content;
        if (name === "viewport") f.viewport = true;
        if (name.startsWith("og:") && og.includes(name.slice(3)))
          f.og[name.slice(3)] = tidy(content, 500);
      },
    })
    .on("link[rel=canonical]", {
      element: (e) => {
        f.canonical = e.getAttribute("href") ?? "";
      },
    })
    .on("h1, h2", {
      element: (e) => {
        const list = e.tagName === "h1" ? f.h1 : f.h2;
        if (list.length >= 50) return;
        list.push("");
        heading = list;
        e.onEndTag(() => {
          heading = null;
        });
      },
      text: (t) => {
        const h: string[] | null = heading;
        if (h && h[h.length - 1].length < 1000) h[h.length - 1] += t.text;
      },
    })
    .on("img", {
      element: (e) => {
        f.images++;
        if (!e.hasAttribute("alt")) f.imagesNoAlt++;
      },
    })
    .on("script", {
      element: () => {
        f.scripts++;
      },
    })
    .on("a[href]", {
      element: (e) => {
        if (f.links.length < 200) f.links.push(tidy(e.getAttribute("href"), 500));
      },
    });

  let bytes = 0;
  let cut = false;
  const body = rw.transform(res).body;
  if (body) {
    const reader = body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BYTES || Date.now() > deadline) {
        cut = true;
        await reader.cancel();
        break;
      }
    }
  }
  f.title = tidy(f.title);
  f.description = tidy(f.description, 500);
  f.lang = tidy(f.lang, 35);
  f.canonical = tidy(f.canonical, 500);
  f.h1 = f.h1
    .map((h) => tidy(h))
    .filter(Boolean)
    .slice(0, 5);
  f.h2 = f.h2
    .map((h) => tidy(h))
    .filter(Boolean)
    .slice(0, 20);
  f.bytes = bytes;
  f.truncated = cut;
  return f;
};

/**
 * One GET per hop with nothing of the caller's attached (no cookies, auth or
 * forwarded headers). Every hop is checked again, and one deadline covers the
 * whole chain including reading the body.
 * @param start - target already passed through safeUrl
 * @param selfHost - the Worker's own hostname
 * @param resolve - DNS check (tests pass a stub)
 */
export const fetchPage = async (
  start: URL,
  selfHost = "",
  resolve: (host: string, signal: AbortSignal) => Promise<boolean> = resolvesPublic,
): Promise<PageResult> => {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  const deadline = Date.now() + TIMEOUT_MS;
  let url = start;
  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    if (!(await resolve(url.hostname, signal)))
      return { error: i ? "redirect to a blocked address" : "give a public http(s) address" };
    const t0 = Date.now();
    const res = await fetch(url.toString(), {
      redirect: "manual",
      signal,
      headers: {
        "User-Agent": "DokimasiaBot/0.1 (+https://github.com/dokimasia-cv/dokimasia)",
        Accept: "text/html",
      },
    });
    const location = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && location) {
      res.body?.cancel().catch(() => {});
      let next: URL | null = null;
      try {
        next = safeUrl(new URL(location, url).toString(), selfHost);
      } catch {
        // Unparseable Location: treated as blocked.
      }
      if (!next) return { error: "redirect to a blocked address" };
      url = next;
      continue;
    }
    if (!/^(?:text\/html|application\/xhtml\+xml)\b/i.test(res.headers.get("content-type") ?? "")) {
      res.body?.cancel().catch(() => {});
      return { error: "not an HTML page", status: res.status };
    }
    const facts = await extract(res, deadline);
    return {
      url: url.toString(),
      status: res.status,
      ms: Date.now() - t0,
      https: url.protocol === "https:",
      redirects: i,
      ...facts,
    };
  }
  return { error: "too many redirects" };
};

/**
 * GET /portfolio?url=: facts about one public page. Rate limited per IP, cached per URL.
 * @param req - incoming request
 * @param env - bindings
 * @param ctx - execution context, for the cache write
 * @param origin - allowed origin
 * @param ip - caller's address, the rate limit key
 */
export const portfolio = async (
  req: Request,
  env: Env,
  ctx: Ctx,
  origin: string,
  ip: string,
): Promise<Response> => {
  const here = new URL(req.url);
  const target = safeUrl(here.searchParams.get("url") ?? "", here.hostname);
  if (!target) return json({ error: "give a public http(s) address" }, 400, origin);

  const cacheKey = new Request(
    `https://cache.dokimasia/portfolio?u=${encodeURIComponent(target.toString())}`,
  );
  const hit = await edgeCache().match(cacheKey);
  if (hit) return json(await hit.json(), 200, origin, { "X-Cache": "hit" });

  if (env.LIMIT) {
    const { success } = await env.LIMIT.limit({ key: ip });
    if (!success)
      return json({ error: "slow down: 10 checks a minute" }, 429, origin, { "Retry-After": "60" });
  }

  let body: PageResult;
  try {
    body = await fetchPage(target, here.hostname);
  } catch (e) {
    const name = (e as { name?: string } | null)?.name;
    body = {
      error:
        name === "TimeoutError" || name === "AbortError"
          ? "site took longer than 5 s"
          : "could not reach the site",
    };
  }
  if (!("error" in body)) {
    ctx.waitUntil(
      edgeCache().put(
        cacheKey,
        new Response(JSON.stringify(body), { headers: { "Cache-Control": "max-age=3600" } }),
      ),
    );
  }
  return json(body, "error" in body ? 502 : 200, origin);
};

/**
 * Answers preflight and turns away other origins and methods.
 * @param req - incoming request
 * @param env - bindings
 * @returns a Response to send straight back, or the request's origin and IP
 */
export const gate = (req: Request, env: Env): Gate => {
  const origins = parseOrigins(env.ALLOWED_ORIGINS);
  const origin = req.headers.get("Origin") ?? "";
  const allowed = origins.includes(origin) ? origin : "";
  if (req.method === "OPTIONS")
    return { response: new Response(null, { status: 204, headers: cors(allowed) }) };
  if (req.method !== "GET" && req.method !== "POST")
    return {
      response: json({ error: "method not allowed" }, 405, allowed, {
        Allow: "GET, POST, OPTIONS",
      }),
    };
  if (!allowed) return { response: json({ error: "origin not allowed" }, 403, "") };
  // CF-Connecting-IP is set by Cloudflare's edge and cannot be spoofed by the client.
  return { origin, origins, ip: req.headers.get("CF-Connecting-IP") ?? "unknown" };
};
