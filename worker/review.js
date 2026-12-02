// POST /review: one AI pass over a resume. The client sends the resume with
// contact details stripped plus the static grade's findings; the model returns
// bullet rewrites, questions, cuts and a headline. Guarded by Turnstile, a
// per-IP and a global daily cap.

export const MODEL = "@cf/openai/gpt-oss-120b";
const MAX_BODY = 40_000;
const PER_IP_DAY = 5;
const GLOBAL_DAY = 200;

const SCHEMA = {
  type: "object",
  properties: {
    headline: {
      type: "object",
      properties: { suggestion: { type: "string" }, why: { type: "string" } },
      required: ["suggestion", "why"],
    },
    bullets: {
      type: "array",
      items: {
        type: "object",
        properties: { original: { type: "string" }, rewrite: { type: "string" }, why: { type: "string" } },
        required: ["original", "rewrite", "why"],
      },
    },
    questions: { type: "array", items: { type: "string" } },
    cuts: {
      type: "array",
      items: { type: "object", properties: { text: { type: "string" }, why: { type: "string" } }, required: ["text", "why"] },
    },
  },
  required: ["headline", "bullets", "questions", "cuts"],
};

const SYSTEM = `You are a blunt, practical tech recruiter and engineering manager reviewing a resume for SaaS software roles.
You get a JSON Resume (contact details removed) and the findings of a rule-based grader.
Return JSON only, matching the schema:
- headline: one line under the name saying what the person does, built only from facts in the resume. Under 90 characters.
- bullets: up to 8 of the weakest bullets or summaries. "original" must be copied exactly, character for character, from the resume. "rewrite" leads with a strong past-tense verb (present tense for a current role), states the result, and says how. Keep every fact and number from the original. NEVER add numbers, tools, team sizes or outcomes that are not in the original; where a metric is missing, leave it out and ask for it in questions instead. "why" is one short sentence.
- questions: up to 5 specific questions whose answers would let the person add a missing metric, scale or scope. Name the role or project each one is about.
- cuts: up to 5 things to remove or shorten (filler, buzzwords, duplicated skills, irrelevant roles), each copied exactly, with a one-sentence why.
Write plainly. No buzzwords like spearheaded, leveraged, synergy, robust, seamless.`;

const norm = (s) => String(s ?? "").replace(/[‐-―−]/g, "-").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();
const clip = (s, n) => norm(s).slice(0, n);
const numbers = (s) => (norm(s).match(/\d[\d,.]*/g) ?? []).map((n) => n.replace(/[,.]+$/, "").replace(/,/g, ""));

// Strips contact details, keeping only what the review needs.
export function trimResume(r) {
  const b = r?.basics ?? {};
  return {
    basics: { label: b.label, summary: b.summary },
    work: r?.work,
    projects: r?.projects,
    education: (r?.education ?? []).map((e) => ({ institution: e.institution, area: e.area, studyType: e.studyType, endDate: e.endDate })),
    skills: r?.skills,
    awards: r?.awards,
  };
}

// Drops anything the model made up: bullets whose original is not in the
// resume, and rewrites with numbers the original does not have.
export function cleanReview(raw, resumeText) {
  const text = norm(resumeText);
  const out = { headline: null, bullets: [], questions: [], cuts: [] };
  if (raw?.headline?.suggestion) out.headline = { suggestion: clip(raw.headline.suggestion, 120), why: clip(raw.headline.why, 300) };
  for (const b of (raw?.bullets ?? []).slice(0, 8)) {
    const original = norm(b?.original);
    const rewrite = clip(b?.rewrite, 400);
    if (!original || !rewrite || !text.includes(original) || rewrite === original) continue;
    const have = new Set(numbers(original));
    if (numbers(rewrite).some((n) => !have.has(n))) continue;
    out.bullets.push({ original, rewrite, why: clip(b?.why, 300) });
  }
  out.questions = (raw?.questions ?? []).map((q) => clip(q, 300)).filter(Boolean).slice(0, 5);
  for (const c of (raw?.cuts ?? []).slice(0, 5)) {
    const t = norm(c?.text);
    if (t && text.includes(t)) out.cuts.push({ text: t, why: clip(c?.why, 300) });
  }
  return out;
}

async function turnstile(token, ip, secret) {
  if (!token) return false;
  const form = new FormData();
  form.append("secret", secret);
  form.append("response", token);
  form.append("remoteip", ip);
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
  return (await res.json()).success === true;
}

// Counts in KV. Eventually consistent, so a burst can slip a little past the cap.
async function underCap(kv, key, cap) {
  const n = Number((await kv.get(key)) ?? 0);
  if (n >= cap) return false;
  await kv.put(key, String(n + 1), { expirationTtl: 172_800 });
  return true;
}

function parse(result) {
  if (result?.response && typeof result.response === "object") return result.response;
  const content = result?.response ?? result?.choices?.[0]?.message?.content ?? "";
  const m = String(content).match(/\{[\s\S]*\}/);
  return m ? JSON.parse(m[0]) : null;
}

export async function review(req, env, ip) {
  const raw = await req.text();
  if (raw.length > MAX_BODY) return { status: 413, body: { error: "resume too large for review" } };
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    return { status: 400, body: { error: "bad JSON" } };
  }
  if (!(await turnstile(input.token, ip, env.TURNSTILE_SECRET))) return { status: 403, body: { error: "verification failed, reload and try again" } };

  const day = new Date().toISOString().slice(0, 10);
  if (!(await underCap(env.KV, `ip:${day}:${ip}`, PER_IP_DAY))) return { status: 429, body: { error: `limit is ${PER_IP_DAY} reviews a day` } };
  if (!(await underCap(env.KV, `all:${day}`, GLOBAL_DAY))) return { status: 429, body: { error: "daily review budget used up, try tomorrow" } };

  const resume = trimResume(input.resume);
  const findings = (input.findings ?? []).slice(0, 40).map((f) => `${f.score}: ${clip(f.message, 200)}${f.evidence ? ` (${clip(f.evidence, 120)})` : ""}`);
  const resumeJson = JSON.stringify(resume);
  const result = await env.AI.run(MODEL, {
    messages: [
      { role: "system", content: SYSTEM },
      { role: "user", content: `Resume:\n${resumeJson}\n\nGrader findings:\n${findings.join("\n")}` },
    ],
    response_format: { type: "json_schema", json_schema: SCHEMA },
    max_tokens: 3000,
  });
  const parsed = parse(result);
  if (!parsed) return { status: 502, body: { error: "the model returned something unreadable, try again" } };
  return { status: 200, body: { model: MODEL, ...cleanReview(parsed, resumeJson) } };
}
