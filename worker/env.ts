/**
 * @file worker/env.ts
 * @desc The Worker's bindings and the few Cloudflare runtime types it uses, written
 *       out here instead of pulling in @cloudflare/workers-types.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

/** Workers rate limiting binding. */
export type RateLimit = { limit: (opts: { key: string }) => Promise<{ success: boolean }> };

/** The part of a KV namespace the review counter uses. */
export type Kv = {
  get: (key: string) => Promise<string | null>;
  put: (key: string, value: string, opts?: { expirationTtl?: number }) => Promise<void>;
};

/** Workers AI binding. */
export type Ai = { run: (model: string, input: Record<string, unknown>) => Promise<unknown> };

/** Bindings from wrangler.toml. The scan Worker has only ALLOWED_ORIGINS and LIMIT. */
export type Env = {
  ALLOWED_ORIGINS?: string;
  LIMIT?: RateLimit;
  KV?: Kv;
  AI?: Ai;
  TURNSTILE_SECRET?: string;
};

/** Execution context passed to fetch(). */
export type Ctx = { waitUntil: (promise: Promise<unknown>) => void };

/** Cloudflare's default edge cache (`caches.default`), which the DOM types lack. */
export const edgeCache = (): Cache => (caches as unknown as { default: Cache }).default;
