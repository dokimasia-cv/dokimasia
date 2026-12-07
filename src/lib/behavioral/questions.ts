/**
 * @file src/lib/behavioral/questions.ts
 * @desc Behavioral interview questions as software companies ask them, grouped by
 *       theme. Each question names where it was reported, and the research notes behind
 *       it (fixtures/private/research/behavioral-research.json) mark how well each
 *       claim is sourced.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

export type Level = "new grad" | "mid" | "senior" | "staff";
export const LEVELS: Level[] = ["new grad", "mid", "senior", "staff"];

export type ThemeId =
  | "conflict"
  | "failure"
  | "deadline"
  | "ambiguity"
  | "ownership"
  | "impact"
  | "influence"
  | "feedback"
  | "motivation";

/** A question theme. Its name, what the interviewer listens for and its follow-up questions are
 *  under "themes.<id>" in messages/<locale>/behavioral.json. */
export type Theme = {
  id: ThemeId;
  /** How many follow-up questions it has, under "followUps.0", "followUps.1" and so on. */
  followUps: number;
};

/** A question. Its text is under "questions.<id>" in behavioral.json. */
export type Question = {
  id: string;
  theme: ThemeId;
  askedBy: string[];
  levels: Level[];
  source: SourceId;
};

export type SourceId =
  | "iio-meta"
  | "tih-questions"
  | "tih-senior"
  | "pragmatic-amazon"
  | "amazon-lp"
  | "levashina2014"
  | "maurer-solamon2006"
  | "tross-maurer2008"
  | "klehe2008"
  | "yuan2006"
  | "ncvs-150";

/** Where a question or rule came from. What it was used for is under "sources.<id>". */
export type Source = {
  id: SourceId;
  title: string;
  by: string;
  year?: number;
  url: string;
};

export const SOURCES: Source[] = [
  {
    id: "iio-meta",
    title: "How software engineering behavioral interviews are evaluated at Meta",
    by: "interviewing.io (excerpt from Beyond Cracking the Coding Interview)",
    url: "https://interviewing.io/blog/how-software-engineering-behavioral-interviews-are-evaluated-meta",
  },
  {
    id: "tih-questions",
    title: "Behavioral interview questions",
    by: "Tech Interview Handbook",
    url: "https://www.techinterviewhandbook.org/behavioral-interview-questions/",
  },
  {
    id: "tih-senior",
    title: "Behavioral interviews for senior candidates",
    by: "Tech Interview Handbook",
    url: "https://www.techinterviewhandbook.org/behavioral-interview-senior-candidates/",
  },
  {
    id: "pragmatic-amazon",
    title: "Learnings from conducting ~1,000 interviews at Amazon",
    by: "The Pragmatic Engineer",
    url: "https://newsletter.pragmaticengineer.com/p/learnings-from-conducting-1000-interviews",
  },
  {
    id: "amazon-lp",
    title: "Leadership Principles",
    by: "Amazon",
    url: "https://www.amazon.jobs/content/en/our-workplace/leadership-principles",
  },
  {
    id: "levashina2014",
    title:
      "The structured employment interview: narrative and quantitative review of the research literature",
    by: "Levashina, Hartwell, Morgeson and Campion, Personnel Psychology",
    year: 2014,
    url: "https://doi.org/10.1111/peps.12052",
  },
  {
    id: "maurer-solamon2006",
    title: "The science and practice of a structured employment interview coaching program",
    by: "Maurer and Solamon, Personnel Psychology",
    year: 2006,
    url: "https://doi.org/10.1111/j.1744-6570.2006.00797.x",
  },
  {
    id: "tross-maurer2008",
    title:
      "The effect of coaching interviewees on subsequent interview performance in structured experience-based interviews",
    by: "Tross and Maurer, Journal of Occupational and Organizational Psychology",
    year: 2008,
    url: "https://doi.org/10.1348/096317907X248653",
  },
  {
    id: "klehe2008",
    title:
      "Transparency in structured interviews: consequences for construct and criterion-related validity",
    by: "Klehe, König, Richter, Kleinmann and Melchers, Human Performance",
    year: 2008,
    url: "https://doi.org/10.1080/08959280801917636",
  },
  {
    id: "yuan2006",
    title: "Towards an integrated understanding of speaking rate in conversation",
    by: "Yuan, Liberman and Cieri, Interspeech",
    year: 2006,
    url: "https://www.ldc.upenn.edu/sites/default/files/interspeech2006-towards-integrated-understanding.pdf",
  },
  {
    id: "ncvs-150",
    title: "Average speaking rate and words per minute",
    by: "VirtualSpeech, citing the National Center for Voice and Speech",
    url: "https://virtualspeech.com/blog/average-speaking-rate-words-per-minute",
  },
];

export const THEMES: Theme[] = [
  {
    id: "conflict",
    followUps: 4,
  },
  {
    id: "failure",
    followUps: 4,
  },
  {
    id: "deadline",
    followUps: 3,
  },
  {
    id: "ambiguity",
    followUps: 3,
  },
  {
    id: "ownership",
    followUps: 4,
  },
  {
    id: "impact",
    followUps: 4,
  },
  {
    id: "influence",
    followUps: 3,
  },
  {
    id: "feedback",
    followUps: 3,
  },
  {
    id: "motivation",
    followUps: 3,
  },
];

export const QUESTIONS: Question[] = [
  {
    id: "conflict-tell-me-about-a-time-you-disagreed-with-",
    theme: "conflict",
    askedBy: ["Meta"],
    levels: ["new grad", "mid", "senior", "staff"],
    source: "iio-meta",
  },
  {
    id: "conflict-tell-me-about-a-conflict-with-a-teammate",
    theme: "conflict",
    askedBy: ["Amazon"],
    levels: ["new grad", "mid", "senior", "staff"],
    source: "tih-questions",
  },
  {
    id: "conflict-how-did-you-handle-a-teammate-who-prefer",
    theme: "conflict",
    askedBy: ["Slack"],
    levels: ["new grad", "mid"],
    source: "tih-questions",
  },
  {
    id: "conflict-how-do-you-handle-difficult-coworkers-an",
    theme: "conflict",
    askedBy: ["Palantir"],
    levels: ["mid", "senior", "staff"],
    source: "tih-questions",
  },
  {
    id: "conflict-tell-me-about-a-time-you-strongly-disagr",
    theme: "conflict",
    askedBy: ["Amazon"],
    levels: ["mid", "senior", "staff"],
    source: "amazon-lp",
  },
  {
    id: "failure-describe-a-situation-when-you-made-a-mis",
    theme: "failure",
    askedBy: ["Meta"],
    levels: ["new grad", "mid", "senior", "staff"],
    source: "iio-meta",
  },
  {
    id: "failure-what-was-your-worst-misstep",
    theme: "failure",
    askedBy: ["Amazon"],
    levels: ["new grad", "mid", "senior", "staff"],
    source: "tih-questions",
  },
  {
    id: "failure-tell-me-about-a-recent-failure-and-what-",
    theme: "failure",
    askedBy: ["ByteDance"],
    levels: ["new grad", "mid", "senior", "staff"],
    source: "tih-questions",
  },
  {
    id: "failure-tell-me-about-a-time-you-would-have-done",
    theme: "failure",
    askedBy: ["Amazon"],
    levels: ["new grad", "mid", "senior", "staff"],
    source: "tih-questions",
  },
  {
    id: "deadline-how-did-you-handle-a-missed-deadline",
    theme: "deadline",
    askedBy: ["Amazon"],
    levels: ["new grad", "mid", "senior", "staff"],
    source: "tih-questions",
  },
  {
    id: "deadline-tell-me-about-a-time-a-project-took-long",
    theme: "deadline",
    askedBy: ["Meta"],
    levels: ["new grad", "mid", "senior", "staff"],
    source: "iio-meta",
  },
  {
    id: "deadline-how-did-you-handle-an-overwhelming-workl",
    theme: "deadline",
    askedBy: ["Hired"],
    levels: ["new grad", "mid"],
    source: "tih-questions",
  },
  {
    id: "deadline-tell-me-about-a-time-you-made-a-decision",
    theme: "deadline",
    askedBy: ["Amazon"],
    levels: ["mid", "senior", "staff"],
    source: "amazon-lp",
  },
  {
    id: "ambiguity-tell-me-about-a-time-you-worked-with-unc",
    theme: "ambiguity",
    askedBy: ["Meta"],
    levels: ["new grad", "mid", "senior", "staff"],
    source: "iio-meta",
  },
  {
    id: "ambiguity-what-s-broken-around-you",
    theme: "ambiguity",
    askedBy: ["Palantir"],
    levels: ["mid", "senior", "staff"],
    source: "tih-questions",
  },
  {
    id: "ambiguity-walk-me-through-a-product-you-launched-s",
    theme: "ambiguity",
    askedBy: ["ByteDance"],
    levels: ["mid", "senior", "staff"],
    source: "tih-questions",
  },
  {
    id: "ownership-tell-me-about-a-time-you-acted-without-y",
    theme: "ownership",
    askedBy: ["Amazon"],
    levels: ["mid", "senior", "staff"],
    source: "tih-questions",
  },
  {
    id: "ownership-tell-me-about-a-time-you-changed-somethi",
    theme: "ownership",
    askedBy: ["Meta"],
    levels: ["new grad", "mid", "senior", "staff"],
    source: "iio-meta",
  },
  {
    id: "ownership-tell-me-about-a-time-you-took-on-somethi",
    theme: "ownership",
    askedBy: ["Amazon"],
    levels: ["new grad", "mid", "senior", "staff"],
    source: "amazon-lp",
  },
  {
    id: "ownership-tell-me-about-a-technical-problem-you-so",
    theme: "ownership",
    askedBy: ["Dropbox", "Stack Overflow"],
    levels: ["new grad", "mid", "senior", "staff"],
    source: "tih-questions",
  },
  {
    id: "ownership-tell-me-about-a-time-you-dug-deep-to-fin",
    theme: "ownership",
    askedBy: ["Amazon"],
    levels: ["new grad", "mid", "senior", "staff"],
    source: "amazon-lp",
  },
  {
    id: "impact-what-project-are-you-most-proud-of-and-w",
    theme: "impact",
    askedBy: ["Meta"],
    levels: ["new grad", "mid", "senior", "staff"],
    source: "iio-meta",
  },
  {
    id: "impact-what-is-your-biggest-achievement",
    theme: "impact",
    askedBy: ["ByteDance"],
    levels: ["new grad", "mid", "senior", "staff"],
    source: "tih-questions",
  },
  {
    id: "impact-tell-me-about-a-difficult-recent-project",
    theme: "impact",
    askedBy: ["Stripe"],
    levels: ["new grad", "mid", "senior", "staff"],
    source: "tih-questions",
  },
  {
    id: "impact-tell-me-about-your-most-challenging-proj",
    theme: "impact",
    askedBy: ["Lyft", "Slack"],
    levels: ["new grad", "mid", "senior", "staff"],
    source: "tih-questions",
  },
  {
    id: "impact-tell-me-about-your-internship-and-what-y",
    theme: "impact",
    askedBy: ["Slack"],
    levels: ["new grad"],
    source: "tih-questions",
  },
  {
    id: "influence-how-have-you-worked-with-senior-manageme",
    theme: "influence",
    askedBy: ["Airbnb"],
    levels: ["senior", "staff"],
    source: "tih-questions",
  },
  {
    id: "influence-tell-me-about-a-time-you-had-to-deliver-",
    theme: "influence",
    askedBy: ["Airbnb"],
    levels: ["mid", "senior", "staff"],
    source: "tih-questions",
  },
  {
    id: "influence-tell-me-about-a-time-you-resolved-a-disa",
    theme: "influence",
    askedBy: ["Meta"],
    levels: ["senior", "staff"],
    source: "iio-meta",
  },
  {
    id: "influence-tell-me-about-a-time-you-helped-a-teamma",
    theme: "influence",
    askedBy: ["Amazon"],
    levels: ["senior", "staff"],
    source: "amazon-lp",
  },
  {
    id: "feedback-how-do-you-handle-criticism",
    theme: "feedback",
    askedBy: [],
    levels: ["new grad", "mid", "senior", "staff"],
    source: "tih-questions",
  },
  {
    id: "feedback-what-would-your-manager-say-about-you",
    theme: "feedback",
    askedBy: ["Palantir"],
    levels: ["new grad", "mid", "senior", "staff"],
    source: "tih-questions",
  },
  {
    id: "feedback-what-would-your-previous-boss-say-is-you",
    theme: "feedback",
    askedBy: ["Twitter"],
    levels: ["new grad", "mid", "senior", "staff"],
    source: "tih-questions",
  },
  {
    id: "feedback-what-is-your-biggest-strength-and-your-a",
    theme: "feedback",
    askedBy: ["Hired"],
    levels: ["new grad", "mid", "senior", "staff"],
    source: "tih-questions",
  },
  {
    id: "feedback-tell-me-about-a-time-you-grew-from-feedb",
    theme: "feedback",
    askedBy: ["Meta"],
    levels: ["new grad", "mid", "senior", "staff"],
    source: "iio-meta",
  },
  {
    id: "motivation-why-do-you-want-to-work-here",
    theme: "motivation",
    askedBy: ["Amazon", "Lyft"],
    levels: ["new grad", "mid", "senior", "staff"],
    source: "tih-questions",
  },
  {
    id: "motivation-what-do-you-want-in-your-next-role",
    theme: "motivation",
    askedBy: ["Lyft"],
    levels: ["new grad", "mid", "senior", "staff"],
    source: "tih-questions",
  },
  {
    id: "motivation-why-are-you-leaving-your-current-job",
    theme: "motivation",
    askedBy: ["Hired"],
    levels: ["mid", "senior", "staff"],
    source: "tih-questions",
  },
  {
    id: "motivation-tell-me-something-most-people-disagree-w",
    theme: "motivation",
    askedBy: ["Palantir"],
    levels: ["new grad", "mid", "senior", "staff"],
    source: "tih-questions",
  },
];

/**
 * Look up a theme by id, throwing when the id is unknown.
 * @param id - theme id
 * @returns the theme
 */
export const themeOf = (id: ThemeId) => {
  const theme = THEMES.find((t) => t.id === id);
  if (!theme) throw new Error(`unknown theme ${id}`);
  return theme;
};
