/**
 * @file worker/scan.ts
 * @desc Scan-only Worker: the portfolio site check and nothing else. No AI, no KV,
 *       no secrets, so it is safe to point a public site at it.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Ctx, Env } from "./env";
import { gate, json, portfolio } from "./portfolio";

export default {
  /**
   * Routes GET /portfolio; everything else is 404.
   * @param req - incoming request
   * @param env - bindings
   * @param ctx - execution context
   */
  fetch: async (req: Request, env: Env, ctx: Ctx): Promise<Response> => {
    const g = gate(req, env);
    if (g.response) return g.response;
    const { pathname } = new URL(req.url);
    try {
      if (req.method === "GET" && pathname === "/portfolio")
        return await portfolio(req, env, ctx, g.origin, g.ip);
    } catch {
      return json({ error: "check failed, try again" }, 502, g.origin);
    }
    return json({ error: "not found" }, 404, g.origin);
  },
};
