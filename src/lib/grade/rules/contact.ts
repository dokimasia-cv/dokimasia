/**
 * @file src/lib/grade/rules/contact.ts
 * @desc Rules for contact details and links: email quality, phone format, placeholder and

 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Resume } from "../../resume/types";
import { W } from "../weights";
import { capped, finding, rule } from "./types";

const FREE = [
  "gmail.com",
  "googlemail.com",
  "outlook.com",
  "icloud.com",
  "me.com",
  "proton.me",
  "protonmail.com",
  "pm.me",
  "fastmail.com",
];
const LEGACY = [
  "hotmail.com",
  "aol.com",
  "yahoo.com",
  "ymail.com",
  "msn.com",
  "live.com",
  "rocketmail.com",
  "comcast.net",
];
const JOKE =
  /xx|sniper|lover|cutie|gamer|420|69|princess|baby|sexy|killer|thug|swag|lol|boss|king|queen|\d{4,}/i;
export const EMAIL_OK = /^[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}$/i;
export const URL_OK = /^(?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d+)?(?:[/?#]\S*)?$/i;
export const STREET =
  /\b\d{1,5}[a-z]?\s+(?:[\w.'-]+\s+){0,3}(?:street|st|avenue|ave|road|rd|boulevard|blvd|lane|ln|drive|dr|court|ct|way|place|pl|terrace|strasse|straße|gatan|rue)\b|\b(?:apt|apartment|unit|suite|flat|p\.?o\.? box)\.?\s*#?\d/i;
const PLACEHOLDER = /yourname|your-name|example\.com|link here|username|\[link\]|lorem/i;

/**
 * Reduce a URL to its lowercase host, without scheme, www or path.
 * @param url - URL or undefined
 * @returns the host, or undefined when there is no URL
 */
const domainOf = (url?: string): string | undefined => {
  return url
    ?.replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0]
    .toLowerCase();
};

type Link = { url: string; path: string };

/**
 * Collect every link in the resume with its path.
 * @param r - resume to scan
 * @returns the non-empty links with where each was found
 */
export const links = (r: Resume): Link[] => {
  const out: (Link | { url?: string; path: string })[] = [
    { url: r.basics.url, path: "basics.url" },
  ];
  (r.basics.profiles ?? []).forEach((p, i) => {
    out.push({ url: p.url, path: `basics.profiles[${i}].url` });
  });
  (r.work ?? []).forEach((w, i) => {
    out.push({ url: w.url, path: `work[${i}].url` });
    (w.engagements ?? []).forEach((e, k) => {
      out.push({ url: e.url, path: `work[${i}].engagements[${k}].url` });
    });
  });
  (r.projects ?? []).forEach((p, i) => {
    out.push({ url: p.url, path: `projects[${i}].url` });
  });
  (r.volunteer ?? []).forEach((v, i) => {
    out.push({ url: v.url, path: `volunteer[${i}].url` });
  });
  (r.certificates ?? []).forEach((v, i) => {
    out.push({ url: v.url, path: `certificates[${i}].url` });
  });
  (r.publications ?? []).forEach((v, i) => {
    out.push({ url: v.url, path: `publications[${i}].url` });
  });
  return out.filter((l): l is Link => !!l.url?.trim());
};

/**
 * Normalise a URL for comparison: lowercase, no scheme, no www and no trailing slash.
 * @param url - URL to normalise
 * @returns the normalised URL
 */
const bare = (url: string) =>
  url
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/+$/, "");

export const contactRules = [
  rule(
    {
      id: "email",
      score: "professionalism",
      title: "Email address",
      why: "An address on your own domain signals care; joke handles and dated providers cost credibility.",
    },
    (c) => {
      const email = c.resume.basics.email?.trim().toLowerCase();
      const at = { paths: ["basics.email"] };
      if (!email)
        return [
          finding("email-missing", W["email-missing"], "No email address found.", undefined, at),
        ];
      if (!EMAIL_OK.test(email))
        return [
          finding(
            "email-syntax",
            W["email-syntax"],
            "Email address is not valid. A typo here means no reply ever reaches you.",
            email,
            at,
          ),
        ];
      const [handle, domain] = email.split("@");
      const out = [];
      if (JOKE.test(handle))
        out.push(
          finding(
            "email-handle",
            W["email-handle"],
            "Email handle reads as a joke or gamer tag.",
            email,
            at,
          ),
        );
      if (LEGACY.includes(domain))
        out.push(
          finding(
            "email-legacy",
            W["email-legacy"],
            "Hotmail/AOL/Yahoo addresses read as dated.",
            email,
            at,
          ),
        );
      else if (/\.edu$|\.ac\.[a-z]{2}$|\.edu\.[a-z]{2}$/.test(domain)) {
        const studying = c.stage === "student" || c.stage === "new-grad";
        out.push(
          finding(
            "email-school",
            studying ? 0 : W["email-school"],
            studying
              ? "School email. Fine while studying, but it may stop working after you graduate."
              : "School email after graduating. These accounts get closed; use an address you control.",
            email,
            at,
          ),
        );
      } else if (!FREE.includes(domain)) {
        out.push(
          finding("email-own-domain", W["email-own-domain"], "Email on your own domain.", email),
        );
        const site = domainOf(c.resume.basics.url);
        if (site && (site === domain || site.endsWith(`.${domain}`))) {
          out.push(
            finding(
              "email-matches-site",
              W["email-matches-site"],
              "Email domain matches your website.",
              `${email} / ${site}`,
            ),
          );
        }
      }
      return out;
    },
  ),
  rule(
    {
      id: "contact",
      score: "professionalism",
      title: "Contact details",
      why: "Recruiters need a way to reach you and somewhere to look.",
    },
    (c) => {
      const b = c.resume.basics;
      const out = [];
      if (b.phone)
        out.push(
          finding(
            "phone",
            W.phone,
            "Phone number listed. Not scored: email is enough for a first reply.",
          ),
        );
      if (b.location?.city || b.location?.address || b.location?.countryCode)
        out.push(finding("location", W.location, "Location listed."));
      if (b.url) out.push(finding("website", W.website, "Personal website listed.", b.url));
      const profiles = (b.profiles ?? []).filter((p) =>
        /github|linkedin|gitlab/i.test(`${p.network} ${p.url}`),
      );
      if (profiles.length)
        out.push(
          finding(
            "profiles",
            Math.min(profiles.length, 2) * W.profile,
            "GitHub/LinkedIn linked.",
            profiles.map((p) => p.url ?? p.username).join(", "),
          ),
        );
      else
        out.push(finding("profiles-missing", W["profiles-missing"], "No GitHub or LinkedIn link."));
      return out;
    },
  ),
  rule(
    {
      id: "placeholder-link",
      score: "professionalism",
      title: "Real links",
      why: "Template placeholders left in links look careless.",
    },
    (c) => {
      const bad = links(c.resume).filter((l) => PLACEHOLDER.test(l.url));
      return bad.length
        ? [
            finding(
              "placeholder-link",
              W["placeholder-link"],
              "Link still has template placeholder text.",
              bad.map((l) => l.url).join(", "),
              { paths: bad.map((l) => l.path) },
            ),
          ]
        : [];
    },
  ),
  rule(
    {
      id: "phone-format",
      score: "professionalism",
      title: "Dialable phone number",
      why: "E.164 allows at most 15 digits, and a number with letters or too few digits cannot be dialled. US and Canadian numbers have 10 digits.",
    },
    (c) => {
      const phone = c.resume.basics.phone?.trim();
      if (!phone) return [];
      const digits = phone.replace(/\D/g, "");
      const na = c.opts.region === "us" || c.opts.region === "ca";
      const bad =
        /[a-z]/i.test(phone.replace(/\b(?:ext|x)\.?\s*\d+$/i, "")) ||
        digits.length < 7 ||
        digits.length > 15 ||
        (na &&
          !phone.startsWith("+") &&
          !(digits.length === 10 || (digits.length === 11 && digits[0] === "1")));
      // "07700 900482": a valid number at home, but a US or Canadian employer can't dial it without the country code.
      const national =
        na &&
        !phone.startsWith("+") &&
        digits[0] === "0" &&
        digits.length >= 9 &&
        digits.length <= 11;
      if (national)
        return [
          finding(
            "phone-format",
            W["phone-format"],
            `This number is written for dialling inside its own country. For jobs in ${c.region.label}, add + and the country code and drop the leading 0${digits.startsWith("07") && digits.length === 11 ? `: +44 ${phone.replace(/^0/, "")} for a UK mobile` : ""}.`,
            phone,
            { paths: ["basics.phone"] },
          ),
        ];
      return bad
        ? [
            finding(
              "phone-format",
              W["phone-format"],
              na
                ? "Phone number does not look dialable. Use 10 digits, or + and the country code."
                : "Phone number does not look dialable. Use + and the country code.",
              phone,
              { paths: ["basics.phone"] },
            ),
          ]
        : [];
    },
  ),
  rule(
    {
      id: "links",
      score: "professionalism",
      title: "Links that work",
      why: "A recruiter clicks at most once. A broken, duplicated or insecure link wastes that click.",
    },
    (c) => {
      const all = links(c.resume);
      const out = [];
      const broken = all.filter((l) => !URL_OK.test(l.url.trim()) && !PLACEHOLDER.test(l.url));
      if (broken.length)
        out.push(
          finding(
            "url-malformed",
            capped(broken.length, W["url-malformed"], W["url-malformed-cap"]),
            "Link is not a valid web address.",
            broken.map((l) => l.url).join(", "),
            { paths: broken.map((l) => l.path) },
          ),
        );
      const http = all.filter((l) => /^http:\/\//i.test(l.url.trim()));
      if (http.length)
        out.push(
          finding(
            "url-http",
            W["url-http"],
            "Link uses http. Browsers warn on these; use https.",
            http.map((l) => l.url).join(", "),
            { paths: http.map((l) => l.path), fix: "tidy-urls" },
          ),
        );
      const own = all.filter((l) => l.path.startsWith("basics"));
      const seen = new Map<string, Link>();
      const dupes = own.filter((l) => {
        const k = bare(l.url);
        if (seen.has(k)) return true;
        seen.set(k, l);
        return false;
      });
      if (dupes.length)
        out.push(
          finding(
            "duplicate-link",
            W["duplicate-link"],
            "The same link is listed twice.",
            dupes.map((l) => l.url).join(", "),
            { paths: dupes.map((l) => l.path), fix: "dedupe-links" },
          ),
        );
      return out;
    },
  ),
  rule(
    {
      id: "profile-shape",
      score: "professionalism",
      title: "Profile links point at you",
      why: "A LinkedIn link should be linkedin.com/in/name and a GitHub link github.com/name. Anything else lands on a login page or someone else's profile.",
    },
    (c) => {
      const out = [];
      for (const l of links(c.resume).filter((x) => x.path.startsWith("basics"))) {
        const [host, ...segs] = bare(l.url).split(/[?#]/)[0].split("/");
        if (/(?:^|\.)linkedin\.com$/.test(host)) {
          if (segs[0] !== "in" || !segs[1])
            out.push(
              finding(
                "profile-shape",
                W["profile-shape"],
                "LinkedIn link is not a profile address. Use linkedin.com/in/yourname.",
                l.url,
                { paths: [l.path] },
              ),
            );
          else if (/-[0-9a-f]{8,}$/.test(segs[1]) && /\d/.test(segs[1].split("-").at(-1) ?? ""))
            out.push(
              finding(
                "linkedin-default",
                W["linkedin-default"],
                "LinkedIn link still has the generated number suffix. Set a custom URL in LinkedIn settings.",
                l.url,
                { paths: [l.path] },
              ),
            );
        } else if (host === "github.com" && !segs[0])
          out.push(
            finding(
              "profile-shape",
              W["profile-shape"],
              "GitHub link has no username. Use github.com/yourname.",
              l.url,
              { paths: [l.path] },
            ),
          );
      }
      return out;
    },
  ),
  rule(
    {
      id: "street-address",
      score: "professionalism",
      title: "City, not street address",
      why: "A full street address adds nothing a recruiter needs and exposes where you live. City and country are enough; some regions still expect more.",
      source: "Research: Grading Evidence (region norms)",
    },
    (c) => {
      const address = c.resume.basics.location?.address;
      if (!address || !STREET.test(address)) return [];
      return [
        finding(
          "street-address",
          c.region.personalDataHurts ? W["street-address"] : 0,
          c.region.personalDataHurts
            ? `${c.region.label}: drop the street address. City and state or country are enough.`
            : "Street address listed. City and country are usually enough.",
          address,
          { paths: ["basics.location"] },
        ),
      ];
    },
  ),
];
