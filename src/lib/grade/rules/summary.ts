/**
 * @file src/lib/grade/rules/summary.ts
 * @desc Rules for the summary and headline, plus the ceiling used to rescale the personality

 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { msg } from "@/i18n/msg";
import { findSkill } from "../skills";
import { allWork } from "../text";
import { BASE } from "../types";
import { W } from "../weights";
import { finding, rule } from "./types";

// A lead role in a title or a bullet. Words, not seniority: a charge nurse or a club treasurer
// counts the same as a team lead.
const LEADS =
  /\b(?:lead|led|leader|charge|preceptor|precepted|supervisor|supervised|manager|managed|chair|chaired|president|captain|coordinator|coordinated|mentor|mentored|head|treasurer|organizer|organized|founded)\b/i;

const OBJECTIVE =
  /\b(?:seeking|looking for) (?:a|an) (?:challenging|rewarding|entry|position|role|opportunity)|opportunity to (?:grow|utilize|leverage)/i;
const SOFT_ADJECTIVES =
  /^(?:hard[- ]?working|team player|detail[- ]oriented|self[- ]starter|motivated|passionate|dedicated|reliable|punctual|fast learner|quick learner|people person|results[- ]driven)$/i;

/**
 * Pull out the numbers, names and real tools: the things only this person could have written.
 * The first word of the text does not count unless it is a number or a known skill, since
 * sentences start with a capital.
 * @param text - summary text
 * @returns the concrete tokens found
 */
const concreteTokens = (text: string): string[] => {
  const tokens = text.match(/\$?\d[\d,.]*[kKmM%+]?|\b[A-Z][\w.+#-]*[a-z0-9][\w.+#-]*\b/g) ?? [];
  return tokens.filter((tok, i) => i > 0 || /\d/.test(tok) || findSkill(tok));
};

/**
 * Give the best raw personality score a document can reach. A resume skips the summary rules
 * (unless a career change), so its ceiling is lower than a CV's. grade() rescales personality
 * by 100 / ceiling so a flawless document of either kind scores 100.
 * @param docType - resume or cv
 * @param stage - career stage
 * @returns the raw ceiling
 */
export const personalityCeiling = (docType: "resume" | "cv", stage: string): number => {
  const identity = W.label + 3 * W.project + W.links;
  const summary =
    docType === "resume" && stage !== "changer" ? 0 : W.summary + W["summary-concrete"];
  return BASE.personality + identity + summary;
};

export const summaryRules = [
  rule(
    {
      id: "summary",
      score: "personality",
    },
    (c) => {
      const summary = c.resume.basics.summary?.trim();
      // Resumes lead with a headline; only career changers need the paragraph.
      if (c.opts.docType === "resume" && c.stage !== "changer") {
        return summary
          ? [
              finding(
                "summary-resume",
                W["summary-resume"],
                msg("rules.summary-resume.message"),
                summary.slice(0, 80),
              ),
            ]
          : [];
      }
      if (!summary)
        return [
          finding("summary-missing", W["summary-missing"], msg("rules.summary-missing.message")),
        ];
      const out = [finding("summary", W.summary, msg("rules.summary.message"))];
      const buzz = c.words.buzzwords(summary);
      const concrete = concreteTokens(summary);
      if (concrete.length >= 3 && buzz.length <= 1)
        out.push(
          finding(
            "summary-concrete",
            W["summary-concrete"],
            msg("rules.summary-concrete.message"),
            concrete.slice(0, 6).join(", "),
          ),
        );
      if (buzz.length >= 2)
        out.push(
          finding(
            "summary-buzz",
            W["summary-buzz"] * buzz.length,
            msg("rules.summary-buzz.message"),
            buzz.join(", "),
          ),
        );
      if (OBJECTIVE.test(summary))
        out.push(finding("objective", W.objective, msg("rules.objective.message")));
      return out;
    },
  ),
  rule(
    {
      id: "identity",
      score: "personality",
    },
    (c) => {
      const out = [];
      if (c.resume.basics.label)
        out.push(finding("label", W.label, msg("rules.label.message"), c.resume.basics.label));
      else if (c.opts.docType === "resume")
        out.push(finding("label-missing", W["label-missing"], msg("rules.label-missing.message")));
      const projects = (c.resume.projects ?? []).filter((p) => p.name);
      if (projects.length)
        out.push(
          finding(
            "projects",
            Math.min(projects.length, 3) * W.project,
            msg("rules.projects.message"),
            projects.map((p) => p.name).join(", "),
          ),
        );
      const linked = [...(c.resume.projects ?? []), ...allWork(c.resume)].filter((e) => e.url);
      if (linked.length)
        out.push(
          finding(
            "links",
            W.links,
            msg("rules.links.message"),
            msg("rules.links.evidence", { n: linked.length }),
          ),
        );
      // Outside software, projects and links mean little. Volunteering with a role (Baert & Vujić
      // 2018) and leadership (Kuhn & Weinberger 2005; Baert & Verhaest 2021) take their place.
      if (c.field === "general") {
        const roles = (c.resume.volunteer ?? []).filter((v) => v.organization && v.position);
        if (roles.length)
          out.push(
            finding(
              "volunteer-role",
              W["volunteer-role"],
              msg("rules.volunteer-role.message"),
              roles.map((v) => `${v.position}, ${v.organization}`).join("; "),
            ),
          );
        const lead = [...allWork(c.resume), ...(c.resume.volunteer ?? [])].find(
          (e) => LEADS.test(e.position ?? "") || (e.highlights ?? []).some((h) => LEADS.test(h)),
        );
        if (lead)
          out.push(
            finding(
              "leadership-role",
              W["leadership-role"],
              msg("rules.leadership-role.message"),
              lead.position,
            ),
          );
      }
      // Students and new grads: clubs, volunteering and activities with a role are a second
      // route to the projects-and-links points. The better route counts; it never lowers a score.
      if ((c.stage === "student" || c.stage === "new-grad") && c.field !== "general") {
        const roles = (c.resume.volunteer ?? []).filter((v) => v.organization && v.position);
        const lead = [...allWork(c.resume), ...(c.resume.volunteer ?? [])].some(
          (e) => LEADS.test(e.position ?? "") || (e.highlights ?? []).some((h) => LEADS.test(h)),
        );
        const viaRoles = Math.min(roles.length, 3) * W.project + (lead ? W.links : 0);
        const viaProjects =
          Math.min(projects.length, 3) * W.project + (linked.length ? W.links : 0);
        if (viaRoles > viaProjects)
          out.push(
            finding(
              "student-roles",
              viaRoles - viaProjects,
              msg("rules.student-roles.message"),
              roles.map((v) => `${v.position}, ${v.organization}`).join("; "),
            ),
          );
      }
      if ((c.resume.interests ?? []).some((i) => i.name))
        out.push(finding("interests", W.interests, msg("rules.interests.message")));
      return out;
    },
  ),
  rule(
    {
      id: "soft-standalone",
      score: "personality",
    },
    (c) => {
      const listed = c.skills.terms.filter(
        (t) => SOFT_ADJECTIVES.test(t.trim()) || findSkill(t)?.kind === "soft",
      );
      if (!listed.length) return [];
      return [
        finding(
          "soft-standalone",
          Math.max(listed.length * W["soft-standalone"], W["soft-standalone-cap"]),
          msg("rules.soft-standalone.message"),
          listed.join(", "),
        ),
      ];
    },
  ),
];
