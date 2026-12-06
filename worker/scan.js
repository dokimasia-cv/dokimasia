// Scan-only Worker: the portfolio site check and nothing else. No AI, no KV,
// no secrets, so it is safe to point a public site at it.
import { gate, json, portfolio } from "./portfolio.js";

export default {
  async fetch(req, env, ctx) {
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
