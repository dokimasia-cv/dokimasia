/**
 * @file worker/index.ts
 * @desc Full Worker: portfolio scan plus AI review. Keep this one private; see README.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Ctx, Env } from "./env";
import { gate, json, portfolio } from "./portfolio";
import { review } from "./review";

export default {
  /**
   * Routes POST /review and GET /portfolio; everything else is 404.
   * @param req - incoming request
   * @param env - bindings
   * @param ctx - execution context
   */
  fetch: async (req: Request, env: Env, ctx: Ctx): Promise<Response> => {
    const g = gate(req, env);
    if (g.response) return g.response;
    const { pathname } = new URL(req.url);
    if (req.method === "POST" && pathname === "/review") {
      try {
        const { status, body } = await review(req, env, g.ip, g.origins);
        return json(body, status, g.origin);
      } catch {
        return json({ error: "review failed, try again" }, 502, g.origin);
      }
    }
    try {
      if (req.method === "GET" && pathname === "/portfolio")
        return await portfolio(req, env, ctx, g.origin, g.ip);
    } catch {
      return json({ error: "check failed, try again" }, 502, g.origin);
    }
    return json({ error: "not found" }, 404, g.origin);
  },
};
