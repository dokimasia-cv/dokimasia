import { allWork } from "../text";
import { W } from "../weights";
import { finding, rule } from "./types";

const FREE = ["gmail.com", "googlemail.com", "outlook.com", "icloud.com", "me.com", "proton.me", "protonmail.com", "pm.me", "fastmail.com"];
const LEGACY = ["hotmail.com", "aol.com", "yahoo.com", "ymail.com", "msn.com", "live.com", "rocketmail.com", "comcast.net"];
const JOKE = /xx|sniper|lover|cutie|gamer|420|69|princess|baby|sexy|killer|thug|swag|lol|boss|king|queen|\d{4,}/i;
const PLACEHOLDER = /yourname|your-name|example\.com|link here|username|\[link\]|lorem/i;

function domainOf(url?: string): string | undefined {
  return url?.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0].toLowerCase();
}

export const contactRules = [
  rule({ id: "email", score: "professionalism", title: "Email address", why: "An address on your own domain signals care; joke handles and dated providers cost credibility." }, (c) => {
    const email = c.resume.basics.email?.toLowerCase();
    if (!email) return [finding("email-missing", W["email-missing"], "No email address found.")];
    const [handle, domain] = email.split("@");
    const out = [];
    if (JOKE.test(handle)) out.push(finding("email-handle", W["email-handle"], "Email handle reads as a joke or gamer tag.", email));
    if (LEGACY.includes(domain)) out.push(finding("email-legacy", W["email-legacy"], "Hotmail/AOL/Yahoo addresses read as dated.", email));
    else if (/\.edu$|\.ac\.[a-z]{2}$|\.edu\.[a-z]{2}$/.test(domain)) {
      out.push(finding("email-school", 0, "School email. Fine while studying, but it may stop working after you graduate.", email));
    } else if (!FREE.includes(domain)) {
      out.push(finding("email-own-domain", W["email-own-domain"], "Email on your own domain.", email));
      const site = domainOf(c.resume.basics.url);
      if (site && (site === domain || site.endsWith(`.${domain}`))) {
        out.push(finding("email-matches-site", W["email-matches-site"], "Email domain matches your website.", `${email} / ${site}`));
      }
    }
    return out;
  }),
  rule({ id: "contact", score: "professionalism", title: "Contact details", why: "Recruiters need a way to reach you and somewhere to look." }, (c) => {
    const b = c.resume.basics;
    const out = [];
    if (b.phone) out.push(finding("phone", W.phone, "Phone number listed."));
    if (b.location?.city || b.location?.address || b.location?.countryCode) out.push(finding("location", W.location, "Location listed."));
    if (b.url) out.push(finding("website", W.website, "Personal website listed.", b.url));
    const profiles = (b.profiles ?? []).filter((p) => /github|linkedin|gitlab/i.test(`${p.network} ${p.url}`));
    if (profiles.length) out.push(finding("profiles", Math.min(profiles.length, 2) * W.profile, "GitHub/LinkedIn linked.", profiles.map((p) => p.url ?? p.username).join(", ")));
    else out.push(finding("profiles-missing", W["profiles-missing"], "No GitHub or LinkedIn link."));
    return out;
  }),
  rule({ id: "placeholder-link", score: "professionalism", title: "Real links", why: "Template placeholders left in links look careless." }, (c) => {
    const urls = [c.resume.basics.url, ...(c.resume.basics.profiles ?? []).map((p) => p.url), ...(c.resume.projects ?? []).map((p) => p.url), ...allWork(c.resume).map((w) => w.url)];
    const bad = urls.filter((u): u is string => !!u && PLACEHOLDER.test(u));
    return bad.length ? [finding("placeholder-link", W["placeholder-link"], "Link still has template placeholder text.", bad.join(", "))] : [];
  }),
];
