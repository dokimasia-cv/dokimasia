// Full Worker: portfolio scan plus AI review. Keep this one private; see README.
import { gate, json, portfolio } from "./portfolio.js";
import { review } from "./review.js";

export default {
  async fetch(req, env, ctx) {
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
