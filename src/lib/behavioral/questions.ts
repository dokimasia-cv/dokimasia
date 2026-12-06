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

export type Theme = {
  id: ThemeId;
  name: string;
  /** What the interviewer is listening for. */
  listensFor: string;
  /** The questions an interviewer digs in with after your first answer. */
  followUps: string[];
};

export type Question = {
  id: string;
  theme: ThemeId;
  text: string;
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

export type Source = {
  id: SourceId;
  title: string;
  by: string;
  year?: number;
  url: string;
  used: string;
};

export const SOURCES: Source[] = [
  {
    id: "iio-meta",
    title: "How software engineering behavioral interviews are evaluated at Meta",
    by: "interviewing.io (excerpt from Beyond Cracking the Coding Interview)",
    url: "https://interviewing.io/blog/how-software-engineering-behavioral-interviews-are-evaluated-meta",
    used: "The eight areas Meta scores, level judged by scope (yourself, a team, several teams), 5-6 questions in 35 minutes with deep follow-ups, and the questions marked Meta.",
  },
  {
    id: "tih-questions",
    title: "Behavioral interview questions",
    by: "Tech Interview Handbook",
    url: "https://www.techinterviewhandbook.org/behavioral-interview-questions/",
    used: "Company question lists gathered from Glassdoor reports: Amazon, Airbnb, Stripe, Palantir, Slack, Lyft, Dropbox, ByteDance and others.",
  },
  {
    id: "tih-senior",
    title: "Behavioral interviews for senior candidates",
    by: "Tech Interview Handbook",
    url: "https://www.techinterviewhandbook.org/behavioral-interview-senior-candidates/",
    used: "Senior candidates are judged on scope, autonomy and impact.",
  },
  {
    id: "pragmatic-amazon",
    title: "Learnings from conducting ~1,000 interviews at Amazon",
    by: "The Pragmatic Engineer",
    url: "https://newsletter.pragmaticengineer.com/p/learnings-from-conducting-1000-interviews",
    used: 'Interviewers probe for what you did yourself and for data. The "we" and missing-result checks.',
  },
  {
    id: "amazon-lp",
    title: "Leadership Principles",
    by: "Amazon",
    url: "https://www.amazon.jobs/content/en/our-workplace/leadership-principles",
    used: "The principles the questions marked Amazon test, and the STAR answer format Amazon names.",
  },
  {
    id: "levashina2014",
    title:
      "The structured employment interview: narrative and quantitative review of the research literature",
    by: "Levashina, Hartwell, Morgeson and Campion, Personnel Psychology",
    year: 2014,
    url: "https://doi.org/10.1111/peps.12052",
    used: 'Past-behavior questions are a distinct format from hypothetical ones. The "I would" check.',
  },
  {
    id: "maurer-solamon2006",
    title: "The science and practice of a structured employment interview coaching program",
    by: "Maurer and Solamon, Personnel Psychology",
    year: 2006,
    url: "https://doi.org/10.1111/j.1744-6570.2006.00797.x",
    used: "Coached preparation raised scores in structured interviews.",
  },
  {
    id: "tross-maurer2008",
    title:
      "The effect of coaching interviewees on subsequent interview performance in structured experience-based interviews",
    by: "Tross and Maurer, Journal of Occupational and Organizational Psychology",
    year: 2008,
    url: "https://doi.org/10.1348/096317907X248653",
    used: "Coaching with practice raised scores in experience-based (behavioral) interviews.",
  },
  {
    id: "klehe2008",
    title:
      "Transparency in structured interviews: consequences for construct and criterion-related validity",
    by: "Klehe, König, Richter, Kleinmann and Melchers, Human Performance",
    year: 2008,
    url: "https://doi.org/10.1080/08959280801917636",
    used: "Candidates who knew what was being assessed scored higher.",
  },
  {
    id: "yuan2006",
    title: "Towards an integrated understanding of speaking rate in conversation",
    by: "Yuan, Liberman and Cieri, Interspeech",
    year: 2006,
    url: "https://www.ldc.upenn.edu/sites/default/files/interspeech2006-towards-integrated-understanding.pdf",
    used: "Casual phone conversation averages about 196 words a minute, so a prepared answer is timed slower.",
  },
  {
    id: "ncvs-150",
    title: "Average speaking rate and words per minute",
    by: "VirtualSpeech, citing the National Center for Voice and Speech",
    url: "https://virtualspeech.com/blog/average-speaking-rate-words-per-minute",
    used: "About 150 words a minute for deliberate speech. The length check uses 140. A secondhand figure.",
  },
];

export const THEMES: Theme[] = [
  {
    id: "conflict",
    name: "conflict",
    listensFor:
      "You disagree on the merits, listen, and land somewhere both sides can work with. Nobody is the villain.",
    followUps: [
      "What was their reasoning, in their words?",
      "What did you say first, exactly?",
      "If it happened again tomorrow, what would you change?",
      "How is your working relationship with them now?",
    ],
  },
  {
    id: "failure",
    name: "failure",
    listensFor:
      "A real mistake that was yours, what you did once you noticed, and what you do differently since.",
    followUps: [
      "When did you first notice, and how?",
      "Who did you tell, and when?",
      "What have you done differently since?",
      "What did it cost: time, users, money?",
    ],
  },
  {
    id: "deadline",
    name: "deadline",
    listensFor:
      "How you cut scope or traded off under pressure, and how early you raised the risk.",
    followUps: [
      "What did you cut, and who agreed to it?",
      "When did you know it would slip, and who did you tell?",
      "What would you have needed to make the original date?",
    ],
  },
  {
    id: "ambiguity",
    name: "ambiguity",
    listensFor:
      "You made progress without a clear spec: what you asked, what you assumed, and how you checked.",
    followUps: [
      "What did you decide on your own, and what did you ask about?",
      "Which assumption turned out wrong?",
      "How did you know you were done?",
    ],
  },
  {
    id: "ownership",
    name: "ownership",
    listensFor:
      "You took on something no one assigned you, or dug past the obvious cause, and saw it through.",
    followUps: [
      "Why you, and not someone else?",
      "What did you have to learn to do it?",
      "How did you find the root cause?",
      "Is it still working today?",
    ],
  },
  {
    id: "impact",
    name: "impact",
    listensFor: "A project where your own decisions mattered, with a result you can measure.",
    followUps: [
      "What part was yours alone?",
      "How did you measure it?",
      "What was the hardest technical decision?",
      "What would you build differently now?",
    ],
  },
  {
    id: "influence",
    name: "influence",
    listensFor:
      "You changed what others did without authority over them: data, a prototype, a write-up, patience.",
    followUps: [
      "Who was hardest to convince, and what changed their mind?",
      "What did you give up to get agreement?",
      "How many people or teams did it affect?",
    ],
  },
  {
    id: "feedback",
    name: "feedback",
    listensFor:
      "Specific feedback you got, that it stung or surprised you, and a change someone else could see.",
    followUps: [
      "What was the feedback, word for word?",
      "What did you change, and who noticed?",
      "What feedback have you given someone else?",
    ],
  },
  {
    id: "motivation",
    name: "motivation",
    listensFor: "A reason that is about this team's work and your own direction, not the perks.",
    followUps: [
      "What do you want to be doing in two years?",
      "What would make you leave this job?",
      "What did you look at to decide?",
    ],
  },
];

const ALL: Level[] = LEVELS;
/**
 * Build a Question, deriving its id from the theme and the first 40 characters of the text.
 * @param theme - theme the question belongs to
 * @param text - the question as asked
 * @param askedBy - companies that reported asking it
 * @param source - id of the source that reported it
 * @param levels - levels it applies to, all by default
 * @returns the question
 */
const q = (
  theme: ThemeId,
  text: string,
  askedBy: string[],
  source: SourceId,
  levels: Level[] = ALL,
): Question => ({
  id: `${theme}-${text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40)}`,
  theme,
  text,
  askedBy,
  levels,
  source,
});

export const QUESTIONS: Question[] = [
  q("conflict", "Tell me about a time you disagreed with a coworker.", ["Meta"], "iio-meta"),
  q("conflict", "Tell me about a conflict with a teammate.", ["Amazon"], "tih-questions"),
  q(
    "conflict",
    "How did you handle a teammate who preferred a different approach?",
    ["Slack"],
    "tih-questions",
    ["new grad", "mid"],
  ),
  q(
    "conflict",
    "How do you handle difficult coworkers and win them over?",
    ["Palantir"],
    "tih-questions",
    ["mid", "senior", "staff"],
  ),
  q(
    "conflict",
    "Tell me about a time you strongly disagreed with your manager or team, and committed anyway.",
    ["Amazon"],
    "amazon-lp",
    ["mid", "senior", "staff"],
  ),
  q(
    "failure",
    "Describe a situation when you made a mistake, and what you learned from it.",
    ["Meta"],
    "iio-meta",
  ),
  q("failure", "What was your worst misstep?", ["Amazon"], "tih-questions"),
  q(
    "failure",
    "Tell me about a recent failure and what you learned.",
    ["ByteDance"],
    "tih-questions",
  ),
  q(
    "failure",
    "Tell me about a time you would have done something differently.",
    ["Amazon"],
    "tih-questions",
  ),
  q("deadline", "How did you handle a missed deadline?", ["Amazon"], "tih-questions"),
  q("deadline", "Tell me about a time a project took longer than expected.", ["Meta"], "iio-meta"),
  q("deadline", "How did you handle an overwhelming workload?", ["Hired"], "tih-questions", [
    "new grad",
    "mid",
  ]),
  q(
    "deadline",
    "Tell me about a time you made a decision quickly with incomplete data.",
    ["Amazon"],
    "amazon-lp",
    ["mid", "senior", "staff"],
  ),
  q(
    "ambiguity",
    "Tell me about a time you worked with unclear requirements.",
    ["Meta"],
    "iio-meta",
  ),
  q("ambiguity", "What's broken around you?", ["Palantir"], "tih-questions", [
    "mid",
    "senior",
    "staff",
  ]),
  q(
    "ambiguity",
    "Walk me through a product you launched, start to finish.",
    ["ByteDance"],
    "tih-questions",
    ["mid", "senior", "staff"],
  ),
  q(
    "ownership",
    "Tell me about a time you acted without your manager's approval.",
    ["Amazon"],
    "tih-questions",
    ["mid", "senior", "staff"],
  ),
  q(
    "ownership",
    "Tell me about a time you changed something beyond your assigned work.",
    ["Meta"],
    "iio-meta",
  ),
  q(
    "ownership",
    "Tell me about a time you took on something outside your area because no one else would.",
    ["Amazon"],
    "amazon-lp",
  ),
  q(
    "ownership",
    "Tell me about a technical problem you solved: how you diagnosed it and your process.",
    ["Dropbox", "Stack Overflow"],
    "tih-questions",
  ),
  q(
    "ownership",
    "Tell me about a time you dug deep to find a root cause.",
    ["Amazon"],
    "amazon-lp",
  ),
  q("impact", "What project are you most proud of, and why?", ["Meta"], "iio-meta"),
  q("impact", "What is your biggest achievement?", ["ByteDance"], "tih-questions"),
  q("impact", "Tell me about a difficult recent project.", ["Stripe"], "tih-questions"),
  q("impact", "Tell me about your most challenging project.", ["Lyft", "Slack"], "tih-questions"),
  q(
    "impact",
    "Tell me about your internship and what you learned beyond technical skills.",
    ["Slack"],
    "tih-questions",
    ["new grad"],
  ),
  q(
    "influence",
    "How have you worked with senior management and multiple teams?",
    ["Airbnb"],
    "tih-questions",
    ["senior", "staff"],
  ),
  q(
    "influence",
    "Tell me about a time you had to deliver terrible news.",
    ["Airbnb"],
    "tih-questions",
    ["mid", "senior", "staff"],
  ),
  q(
    "influence",
    "Tell me about a time you resolved a disagreement across two or more teams.",
    ["Meta"],
    "iio-meta",
    ["senior", "staff"],
  ),
  q("influence", "Tell me about a time you helped a teammate grow.", ["Amazon"], "amazon-lp", [
    "senior",
    "staff",
  ]),
  q("feedback", "How do you handle criticism?", [], "tih-questions"),
  q("feedback", "What would your manager say about you?", ["Palantir"], "tih-questions"),
  q(
    "feedback",
    "What would your previous boss say is your biggest strength?",
    ["Twitter"],
    "tih-questions",
  ),
  q(
    "feedback",
    "What is your biggest strength, and your area of growth?",
    ["Hired"],
    "tih-questions",
  ),
  q("feedback", "Tell me about a time you grew from feedback.", ["Meta"], "iio-meta"),
  q("motivation", "Why do you want to work here?", ["Amazon", "Lyft"], "tih-questions"),
  q("motivation", "What do you want in your next role?", ["Lyft"], "tih-questions"),
  q("motivation", "Why are you leaving your current job?", ["Hired"], "tih-questions", [
    "mid",
    "senior",
    "staff",
  ]),
  q(
    "motivation",
    "Tell me something most people disagree with you on.",
    ["Palantir"],
    "tih-questions",
  ),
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
/**
 * Look up a question by id.
 * @param id - question id
 * @returns the question, or undefined when none matches
 */
export const findQuestion = (id: string) => QUESTIONS.find((x) => x.id === id);
