/**
 * @file src/lib/portfolio/grade-site.ts
 * @desc Grades a portfolio page from the facts the Worker extracted: HTTPS, title,
 *       description, preview image, headings, links, images and speed.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { toScore } from "@/lib/utils/number";
import { finding } from "../grade/rules/types";
import type { Finding, Score } from "../grade/types";
import type { Resume } from "../resume/types";
import type { SiteFacts } from "./types";

const GENERIC_TITLES =
  /^(?:home|index|portfolio|my portfolio|react app|vite \+ react(?: \+ ts)?|next\.js|create next app|untitled|document)$/i;

/**
 * Read the bare hostname of a URL, adding https when there is no scheme.
 * @param u - URL text
 * @returns the lowercase host without www, or an empty string
 */
const host = (u?: string) => {
  try {
    return u
      ? new URL(/^https?:/i.test(u) ? u : `https://${u}`).hostname
          .replace(/^www\./, "")
          .toLowerCase()
      : "";
  } catch {
    return "";
  }
};

/**
 * Grade a portfolio page from the facts the Worker extracted. The base score is 50.
 * @param f - the page facts
 * @param resume - the resume to compare against
 * @returns the score and findings
 */
export const gradeSite = (f: SiteFacts, resume: Resume): Score => {
  const out: Finding[] = [];
  const add = (id: string, delta: number, msg: string, ev?: string) =>
    out.push(finding(id, delta, msg, ev));
  const siteHost = host(f.url);
  const links = f.links.map((l) => l.trim());
  const abs = links.filter((l) => /^https?:/i.test(l));

  add(
    f.https ? "https" : "no-https",
    f.https ? 5 : -10,
    f.https ? "Served over HTTPS." : "No HTTPS. Browsers mark the site as not secure.",
  );

  if (!f.title)
    add("no-title", -10, "No page title. The browser tab and search results show the bare URL.");
  else if (GENERIC_TITLES.test(f.title))
    add("generic-title", -5, "Page title is a template default.", f.title);
  else add("title", 5, "Page has a real title.", f.title);

  if (f.description) add("description", 5, "Has a meta description for search and link previews.");
  else
    add(
      "no-description",
      -5,
      "No meta description. Search results and shared links show no summary.",
    );

  if (f.og.image) add("og-image", 5, "Has a link preview image (og:image).");
  else
    add(
      "no-og-image",
      -3,
      "No og:image, so links shared in Slack or LinkedIn have no preview card.",
    );

  if (!f.viewport)
    add("no-viewport", -10, "No viewport tag. On phones the page renders zoomed out.");
  if (!f.lang)
    add("no-lang", -2, "No lang attribute on <html>; screen readers guess the language.");

  const jsOnly = !f.h1.length && abs.length < 3 && f.scripts >= 5;
  if (jsOnly)
    add(
      "js-only",
      -8,
      "The HTML is nearly empty until JavaScript runs. Crawlers and preview bots may see a blank page; pre-render or static-export it.",
    );
  else if (f.h1.length) add("h1", 5, "Has a main heading.", f.h1[0]);
  else add("no-h1", -5, "No <h1>. Say who you are in a heading.");

  const surname = resume.basics.name?.trim().split(/\s+/).pop()?.toLowerCase();
  if (
    surname &&
    surname.length > 1 &&
    [f.title, ...f.h1, f.og.title ?? ""].some((t) => t.toLowerCase().includes(surname))
  )
    add("name", 5, "Your name is in the title or heading.");

  const emailHost = host(resume.basics.email?.split("@")[1]);
  if (emailHost && siteHost && (emailHost === siteHost || siteHost.endsWith(`.${emailHost}`)))
    add("email-domain", 8, "Email domain matches the site.", emailHost);

  if (!jsOnly) {
    if (abs.some((l) => /github\.com\//i.test(l))) add("github-link", 5, "Links to GitHub.");
    else add("no-github-link", -3, "No GitHub link on the page.");
    if (abs.some((l) => /linkedin\.com\//i.test(l))) add("linkedin-link", 3, "Links to LinkedIn.");
    if (links.some((l) => /^mailto:/i.test(l))) add("contact", 5, "Has an email link.");
    else add("no-contact", -5, "No mailto link. Make contacting you one click.");

    // Work named on the resume should be clickable from the site.
    const wanted = [
      ...(resume.projects ?? []).map((p) => p.url),
      ...(resume.work ?? []).flatMap((w) => [w.url, ...(w.engagements ?? []).map((e) => e.url)]),
    ]
      .map(host)
      .filter((h) => h && h !== siteHost);
    const linked = new Set(abs.map(host));
    const hits = [...new Set(wanted)].filter((h) => linked.has(h));
    if (hits.length)
      add(
        "resume-links",
        Math.min(hits.length, 3) * 3,
        "Links to work named on your resume.",
        hits.join(", "),
      );
    else if (wanted.length)
      add("no-resume-links", -3, "None of the projects on your resume are linked from the site.");
  }

  if (f.imagesNoAlt)
    add(
      "img-alt",
      -Math.min(f.imagesNoAlt * 2, 10),
      "Images without alt text.",
      `${f.imagesNoAlt} of ${f.images}`,
    );
  if (f.bytes > 500_000) add("heavy", -5, "HTML over 500 KB.", `${Math.round(f.bytes / 1000)} KB`);
  if (f.ms > 2500) add("slow", -5, "Took over 2.5 s to respond.", `${f.ms} ms`);
  if (f.redirects > 1)
    add("redirects", -2, "Several redirects before the page loads.", `${f.redirects}`);

  return { score: toScore(50 + out.reduce((s, x) => s + x.delta, 0)), findings: out };
};
