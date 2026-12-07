// Offline cache for a static host. Rules:
// - HTML and Next's page data: network first, so a new deploy shows up on the
//   next load and stale HTML can never pin old chunks. Cache is the fallback.
// - Hashed files under _next/static: all precached at install, then cache first; they never change.
// - Other same-site files (dictionaries, pdf.js worker, listings): cache first
//   inside this build's cache, so a new build fetches them once again.
// - Anything cross-origin (GitHub API, a Worker) or not a GET is left alone.
// scripts/build/postbuild.ts fills in the three constants below.
const VERSION = "dev";
const SHELL = [];
const ASSETS = [];

const BASE = new URL(self.registration.scope).pathname;
const STATIC = "dokimasia-static";
const PAGES = `dokimasia-${VERSION}`;
const hashed = (path) => path.startsWith(`${BASE}_next/static/`);

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const urls = SHELL.map((p) => BASE + p);
      await (await caches.open(PAGES)).addAll(urls.filter((u) => !hashed(u)));
      // Every hashed file of this build, not only the shell's: a tab opened on this build can
      // lazy-load a chunk (the editor, pdf.js) after a newer deploy has replaced it on the host.
      // Files unchanged since the last build keep their hash and are already cached.
      const cache = await caches.open(STATIC);
      const all = [...new Set([...urls.filter(hashed), ...ASSETS.map((p) => BASE + p)])];
      const have = await Promise.all(all.map((u) => cache.match(u)));
      await cache.addAll(all.filter((_, i) => !have[i]));
    })(),
  );
});

// An update waits until every tab on the old build has closed (no
// skipWaiting), so a page never loses the chunks it was built with.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) if (name.startsWith("dokimasia-") && name !== STATIC && name !== PAGES) await caches.delete(name);
      const keep = new Set(ASSETS.map((p) => BASE + p));
      const cache = await caches.open(STATIC);
      for (const req of await cache.keys()) if (!keep.has(new URL(req.url).pathname)) await cache.delete(req);
      await self.clients.claim();
    })(),
  );
});

const storable = (res) => res.ok && res.status === 200 && res.type === "basic";

async function cacheFirst(request, name) {
  const cache = await caches.open(name);
  const hit = await cache.match(request, { ignoreSearch: true });
  if (hit) return hit;
  const res = await fetch(request);
  if (storable(res)) await cache.put(request, res.clone());
  return res;
}

async function networkFirst(request) {
  const cache = await caches.open(PAGES);
  try {
    const res = await fetch(request);
    if (storable(res)) await cache.put(request, res.clone());
    return res;
  } catch (e) {
    const hit = await cache.match(request, { ignoreSearch: true });
    if (hit) return hit;
    throw e;
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || request.headers.has("range")) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE) || url.pathname === `${BASE}sw.js`) return;
  if (hashed(url.pathname)) event.respondWith(cacheFirst(request, STATIC));
  else if (request.mode === "navigate" || /(?:\/|\.html|\.txt)$/.test(url.pathname)) event.respondWith(networkFirst(request));
  else event.respondWith(cacheFirst(request, PAGES));
});
