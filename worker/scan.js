// Scan-only Worker: the portfolio site check and nothing else. No AI, no KV,
// no secrets, so it is safe to point a public site at it.
import { gate, json, portfolio } from "./portfolio.js";

export default {
  async fetch(req, env, ctx) {
    const g = gate(req, env);
    if (g.response) return g.response;
    const { pathname } = new URL(req.url);
    if (req.method === "GET" && pathname === "/portfolio") return portfolio(req, env, ctx, g.origin, g.ip);
    return json({ error: "not found" }, 404, g.origin);
  },
};
