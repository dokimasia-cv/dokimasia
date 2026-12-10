/**
 * @file src/lib/grade/rules/contact.ts
 * @desc Rules for contact details and links: email quality, phone format, placeholder and

 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { msg } from "@/i18n/msg";
import type { Resume } from "../../resume/types";
import { PROFILE_MAX, PROFILE_NETWORKS } from "../field";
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
    },
    (c) => {
      const email = c.resume.basics.email?.trim().toLowerCase();
      const at = { paths: ["basics.email"] };
      if (!email)
        return [
          finding(
            "email-missing",
            W["email-missing"],
            msg("rules.email-missing.message"),
            undefined,
            at,
          ),
        ];
      if (!EMAIL_OK.test(email))
        return [
          finding("email-syntax", W["email-syntax"], msg("rules.email-syntax.message"), email, at),
        ];
      const [handle, domain] = email.split("@");
      const out = [];
      if (JOKE.test(handle))
        out.push(
          finding("email-handle", W["email-handle"], msg("rules.email-handle.message"), email, at),
        );
      if (LEGACY.includes(domain))
        out.push(
          finding("email-legacy", W["email-legacy"], msg("rules.email-legacy.message"), email, at),
        );
      else if (/\.edu$|\.ac\.[a-z]{2}$|\.edu\.[a-z]{2}$/.test(domain)) {
        const studying = c.stage === "student" || c.stage === "new-grad";
        out.push(
          finding(
            "email-school",
            studying ? 0 : W["email-school"],
            studying ? msg("rules.email-school.studying") : msg("rules.email-school.graduated"),
            email,
            at,
          ),
        );
      } else if (!FREE.includes(domain)) {
        out.push(
          finding(
            "email-own-domain",
            W["email-own-domain"],
            msg("rules.email-own-domain.message"),
            email,
          ),
        );
        const site = domainOf(c.resume.basics.url);
        if (site && (site === domain || site.endsWith(`.${domain}`))) {
          out.push(
            finding(
              "email-matches-site",
              W["email-matches-site"],
              msg("rules.email-matches-site.message"),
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
    },
    (c) => {
      const b = c.resume.basics;
      const out = [];
      if (b.phone) out.push(finding("phone", W.phone, msg("rules.phone.message")));
      if (b.location?.city || b.location?.address || b.location?.countryCode)
        out.push(finding("location", W.location, msg("rules.location.message")));
      if (b.url) out.push(finding("website", W.website, msg("rules.website.message"), b.url));
      const profiles = (b.profiles ?? []).filter((p) =>
        PROFILE_NETWORKS[c.field].test(`${p.network} ${p.url}`),
      );
      if (profiles.length)
        out.push(
          finding(
            "profiles",
            Math.min(profiles.length, PROFILE_MAX[c.field]) * W.profile,
            msg("rules.profiles.message", { field: c.field }),
            profiles.map((p) => p.url ?? p.username).join(", "),
          ),
        );
      else
        out.push(
          finding(
            "profiles-missing",
            W["profiles-missing"],
            msg("rules.profiles-missing.message", { field: c.field }),
          ),
        );
      return out;
    },
  ),
  rule(
    {
      id: "placeholder-link",
      score: "professionalism",
    },
    (c) => {
      const bad = links(c.resume).filter((l) => PLACEHOLDER.test(l.url));
      return bad.length
        ? [
            finding(
              "placeholder-link",
              W["placeholder-link"],
              msg("rules.placeholder-link.message"),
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
            digits.startsWith("07") && digits.length === 11
              ? msg("rules.phone-format.ukMobile", {
                  label: msg(`common.regions.${c.regionId}`),
                  phone: phone.replace(/^0/, ""),
                })
              : msg("rules.phone-format.message", { label: msg(`common.regions.${c.regionId}`) }),
            phone,
            { paths: ["basics.phone"] },
          ),
        ];
      return bad
        ? [
            finding(
              "phone-format",
              W["phone-format"],
              na ? msg("rules.phone-format.dialableNa") : msg("rules.phone-format.dialable"),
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
            msg("rules.url-malformed.message"),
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
            msg("rules.url-http.message"),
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
            msg("rules.duplicate-link.message"),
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
                msg("rules.profile-shape.message"),
                l.url,
                { paths: [l.path] },
              ),
            );
          else if (/-[0-9a-f]{8,}$/.test(segs[1]) && /\d/.test(segs[1].split("-").at(-1) ?? ""))
            out.push(
              finding(
                "linkedin-default",
                W["linkedin-default"],
                msg("rules.linkedin-default.message"),
                l.url,
                { paths: [l.path] },
              ),
            );
        } else if (host === "github.com" && !segs[0])
          out.push(
            finding(
              "profile-shape",
              W["profile-shape"],
              msg("rules.profile-shape.message2"),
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
    },
    (c) => {
      const address = c.resume.basics.location?.address;
      if (!address || !STREET.test(address)) return [];
      return [
        finding(
          "street-address",
          c.region.personalDataHurts ? W["street-address"] : 0,
          c.region.personalDataHurts
            ? msg("rules.street-address.hurts", { label: msg(`common.regions.${c.regionId}`) })
            : msg("rules.street-address.listed"),
          address,
          { paths: ["basics.location"] },
        ),
      ];
    },
  ),
];
