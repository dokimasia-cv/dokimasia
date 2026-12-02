import type { Resume } from "../resume/types";
import { REGIONS } from "./region";
import { bullets, corpus } from "./text";
import { Tally, type GradeOptions, type Score } from "./types";

const FREE = ["gmail.com", "googlemail.com", "outlook.com", "icloud.com", "me.com", "proton.me", "protonmail.com", "pm.me", "fastmail.com"];
const LEGACY = ["hotmail.com", "aol.com", "yahoo.com", "ymail.com", "msn.com", "live.com", "rocketmail.com", "comcast.net"];
const JOKE = /xx|sniper|lover|cutie|gamer|420|69|princess|baby|sexy|killer|thug|swag|lol|boss|king|queen|\d{4,}/i;
const SENSITIVE = /\b(?:date of birth|d\.o\.b|dob|born on|marital status|married|nationality|religion|gender|sex:)\b/i;
const FIRST_PERSON = /\b(?:I|me|my|myself)\b/g;

function domainOf(url?: string): string | undefined {
  return url?.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0].toLowerCase();
}

export function professionalism(resume: Resume, opts: GradeOptions): Score {
  const t = new Tally(60);
  const { basics } = resume;
  const rules = REGIONS[opts.region];

  const email = basics.email?.toLowerCase();
  if (!email) t.add("email-missing", -15, "No email address found.");
  else {
    const [handle, domain] = email.split("@");
    if (JOKE.test(handle)) t.add("email-handle", -10, "Email handle reads as a joke or gamer tag.", email);
    if (LEGACY.includes(domain)) t.add("email-legacy", -5, "Hotmail/AOL/Yahoo addresses read as dated.", email);
    else if (!FREE.includes(domain)) {
      t.add("email-own-domain", 10, "Email on your own domain.", email);
      const site = domainOf(basics.url);
      if (site && (site === domain || site.endsWith(`.${domain}`))) {
        t.add("email-matches-site", 5, "Email domain matches your website.", `${email} / ${site}`);
      }
    }
  }

  if (basics.phone) t.add("phone", 3, "Phone number listed.");
  if (basics.location?.city || basics.location?.address || basics.location?.countryCode) t.add("location", 3, "Location listed.");
  if (basics.url) t.add("website", 4, "Personal website listed.", basics.url);
  const profiles = (basics.profiles ?? []).filter((p) => /github|linkedin|gitlab/i.test(`${p.network} ${p.url}`));
  if (profiles.length) t.add("profiles", Math.min(profiles.length, 2) * 3, "GitHub/LinkedIn linked.", profiles.map((p) => p.url ?? p.username).join(", "));
  else t.add("profiles-missing", -4, "No GitHub or LinkedIn link.");

  const hasPhoto = opts.layout?.hasPhoto ?? resume.meta?.offerready?.hasPhoto ?? !!basics.image;
  const photo = rules.photo[opts.docType];
  if (photo === "avoid" && hasPhoto) t.add("photo-avoid", -8, `${rules.label}: a photo invites bias concerns and many recruiters discard these.`);
  if (photo === "expected" && !hasPhoto) t.add("photo-expected", -8, `${rules.label} ${opts.docType === "cv" ? "CV" : "resume"}: a professional photo is expected.`);

  const text = corpus(resume);
  const sensitive = text.match(SENSITIVE);
  if (sensitive && rules.personalDataHurts) t.add("personal-data", -8, `${rules.label}: leave out birth date, marital status and nationality.`, sensitive[0]);

  const pronouns = bullets(resume).join(" ").match(FIRST_PERSON) ?? [];
  if (pronouns.length >= 2) t.add("first-person", -5, "Bullets use I/me/my. Start with the verb instead.", `${pronouns.length} uses`);

  const pages = opts.layout?.pages;
  if (pages && pages > rules.maxPages[opts.docType]) {
    t.add("length", -5, `${pages} pages is long for a ${opts.docType} in ${rules.label} (max ${rules.maxPages[opts.docType]}).`);
  }
  return t.result();
}
