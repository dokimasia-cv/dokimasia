import { yearOf } from "../../parse/dates";
import { ACTION_VERBS, allWork, MONEY, QUANTIFIED, SCALE } from "../text";
import { W } from "../weights";
import { finding, rule } from "./types";

const BOCK = "Laszlo Bock, XYZ formula (2014)";
const EVIDENCE = "Research: Grading Evidence";
const METHOD = /\b(?:by|using|via|through|with|built|building|rewriting|migrating|introducing|automating)\b/i;
const WEAK = /^(?:responsible for|helped|help|worked on|assisted|involved in|tasked with|participated in|duties included|in charge of)\b/i;
const SENIOR = /\b(?:senior|sr\.?|lead|principal|staff|head of|director|vp|chief)\b/i;
const SCOPE = /\b(?:team of \d+|\d+\s+(?:engineers|people|reports|developers)|led|owned|managed|mentored|hired|architected|roadmap|org-wide|company-wide|across \d+)\b/i;
const CLONE = /\b(?:to-?do(?: list)? app|weather app|calculator|(?:netflix|spotify|twitter|amazon|airbnb|youtube|instagram|uber) clone|tic[- ]tac[- ]toe|portfolio website)\b/i;

export const impactRules = [
  rule({ id: "no-work", score: "hirability", title: "Has experience", why: "Recruiters scan titles and dates first.", source: "Ladders eye-tracking (2018)" }, (c) =>
    c.resume.work?.length ? [] : [finding("no-work-hire", W["no-work-hire"], "No work experience found.")]),
  rule({ id: "xyz", score: "hirability", title: "Impact bullets (XYZ)", why: "Accomplished X, measured by Y, by doing Z. A number plus how you got it beats a number alone.", source: BOCK }, (c) => {
    let xyz = 0;
    let metric = 0;
    for (const b of c.bullets) {
      if (!QUANTIFIED.test(b)) continue;
      if (METHOD.test(b) || c.skills.hard.some((h) => b.includes(h))) xyz++;
      else metric++;
    }
    if (!xyz && !metric) {
      return c.bullets.length >= 3 ? [finding("no-numbers", W["no-numbers"], "No numbers anywhere. Add users, %, $, time saved.")] : [];
    }
    const pts = Math.min(xyz * W.xyz + metric * W["metric-only"], W["quantified-cap"]);
    return [finding("xyz", pts, "Bullets with numbers.", `${xyz} with a method, ${metric} number only, of ${c.bullets.length}`)];
  }),
  rule({ id: "real-figures", score: "hirability", title: "Revenue, users, clients", why: "Real figures are checkable and rare, more so early in a career.", source: EVIDENCE }, (c) => {
    const figures = [...new Set(c.bullets.flatMap((l) => [l.match(MONEY)?.[0], l.match(SCALE)?.[0]]).filter((f): f is string => !!f))];
    if (!figures.length) return [];
    const pts = Math.min(figures.length * W["real-figures"], W["real-figures-cap"]) * (c.early ? W["early-multiplier"] : 1);
    return [finding("real-figures", pts, c.early ? "Real revenue/user figures this early in a career stand out." : "Real revenue/user figures.", figures.slice(0, 4).join(", "))];
  }),
  rule({ id: "verbs", score: "hirability", title: "Strong openers", why: "Bullets that start with what you did read faster than ones that start with a duty.", source: "Research: Static Text Heuristics" }, (c) => {
    const hs = c.highlights.map((h) => h.text);
    const out = [];
    const weak = hs.filter((h) => WEAK.test(h));
    if (weak.length) out.push(finding("weak-opener", Math.max(weak.length * W["weak-opener"], W["weak-opener-cap"]), "Weak openers. Lead with the action.", weak[0]));
    if (hs.length >= 3) {
      const strong = hs.filter((h) => ACTION_VERBS.has(h.split(/\s+/)[0].toLowerCase().replace(/[^a-z-]/g, "")));
      if (strong.length / hs.length >= 0.6) out.push(finding("action-verbs", W["action-verbs"], "Bullets start with action verbs."));
    }
    return out;
  }),
  rule({ id: "live-links", score: "hirability", title: "Shipped work", why: "A live link is proof.", source: EVIDENCE }, (c) =>
    [...allWork(c.resume), ...(c.resume.projects ?? [])].some((e) => e.url) ? [finding("live-links", W["live-links"], "Shipped work with live links.")] : []),
  rule({ id: "skills-listed", score: "hirability", title: "Skills", why: "Hard skills count for more than soft skills, about three to one." }, (c) => {
    const out = [];
    if (c.skills.hard.length) out.push(finding("hard-skills", Math.min(c.skills.hard.length * W["hard-skill"], W["hard-skill-cap"]), "Hard skills listed.", `${c.skills.hard.length}`));
    if (c.skills.soft.length) out.push(finding("soft-skills", Math.min(c.skills.soft.length * W["soft-skill"], W["soft-skill-cap"]), "Soft skills count for about a third of hard skills.", c.skills.soft.join(", ")));
    return out;
  }),
  rule({ id: "seniority", score: "hirability", title: "Title fits experience", why: "A senior title with under 3 years reads as inflated.", source: EVIDENCE }, (c) => {
    const work = c.resume.work ?? [];
    const title = [c.resume.basics.label, work[0]?.position].filter(Boolean).join(" ");
    const first = Math.min(...work.map((w) => yearOf(w.startDate) ?? c.now), c.now);
    const out = [];
    if (SENIOR.test(title) && c.now - first < 3 && !/founder/i.test(title)) out.push(finding("seniority", W.seniority, "Senior title with under 3 years of experience.", title));
    if (work.length && work.every((w) => !w.startDate)) out.push(finding("no-dates", W["no-dates"], "Work entries have no dates."));
    return out;
  }),
  rule({ id: "gpa", score: "professionalism", title: "GPA", why: "Show GPA only when it helps: students and new grads with 3.5+.", source: EVIDENCE }, (c) => {
    const gpa = (c.resume.education ?? []).map((e) => Number(e.score?.match(/\d\.\d+/)?.[0])).find((n) => n > 0 && n <= 4.3);
    if (!gpa) return [];
    if (gpa < 3.5) return [finding("gpa", W.gpa, `GPA ${gpa} is below the usual 3.5 bar. Leave it off.`)];
    return ["student", "new-grad"].includes(c.stage) ? [finding("gpa-strong", W["gpa-strong"], `GPA ${gpa} helps at this stage.`)] : [];
  }),
  rule({ id: "tutorial-clone", score: "hirability", title: "Beyond tutorials", why: "Clone projects with no users or scale look like coursework.", source: EVIDENCE }, (c) => {
    const clones = (c.resume.projects ?? []).filter((p) => {
      const text = `${p.name ?? ""} ${p.description ?? ""} ${(p.highlights ?? []).join(" ")}`;
      return CLONE.test(text) && !SCALE.test(text) && !QUANTIFIED.test(text);
    });
    return clones.length ? [finding("tutorial-clone", W["tutorial-clone"] * clones.length, "Tutorial-style project with no users or scale. Add who uses it or what is hard about it.", clones.map((p) => p.name).join(", "))] : [];
  }),
  rule({ id: "scope", score: "hirability", title: "Scope at seniority", why: "Experienced candidates are judged on scope: team size, systems owned, people led.", source: "Gergely Orosz, The Tech Resume Inside Out" }, (c) =>
    c.stage === "experienced" && !SCOPE.test(c.body) ? [finding("scope-missing", W["scope-missing"], "No scope language for 8+ years: team size, what you owned, who you led.")] : []),
];

