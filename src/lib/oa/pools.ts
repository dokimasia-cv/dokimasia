/**
 * @file src/lib/oa/pools.ts
 * @desc Shared rubric items, explain questions, traps and decision templates that every
 *       practice brief builds on, plus the define helper that merges them in.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Brief, BriefSource, Decision, ExplainQuestion, RubricItem, Trap } from "./types";

// Shared content. A brief adds its specifics on top of these.

export const RUBRIC: RubricItem[] = [
  {
    id: "g-core-flow",
    group: "correctness",
    text: "The main flow in the brief works end to end on a fresh clone.",
    weight: 10,
  },
  {
    id: "g-every-req",
    group: "correctness",
    text: "Every stated requirement is either done or listed as cut, with the reason.",
    weight: 8,
  },
  {
    id: "g-edge-input",
    group: "correctness",
    text: "Empty, huge, negative and malformed input do not break it.",
    weight: 5,
  },
  {
    id: "g-structure",
    group: "code quality",
    text: "Files and components each have one job, and the names say what it is.",
    weight: 6,
  },
  {
    id: "g-no-dead",
    group: "code quality",
    text: "No dead code, commented-out blocks, stray console logs or unused dependencies.",
    weight: 3,
  },
  {
    id: "g-consistent",
    group: "code quality",
    text: "One style throughout: formatter and linter run clean.",
    weight: 3,
  },
  {
    id: "g-history",
    group: "code quality",
    text: "Commit history shows the work in steps, not one dump at the end.",
    weight: 4,
  },
  {
    id: "g-loading",
    group: "error and loading states",
    text: "Every async action shows a loading state.",
    weight: 4,
  },
  {
    id: "g-errors",
    group: "error and loading states",
    text: "Failed requests show a message the user can act on, and the app recovers.",
    weight: 5,
  },
  {
    id: "g-empty",
    group: "error and loading states",
    text: "Empty results have their own state instead of a blank screen.",
    weight: 3,
  },
  {
    id: "g-tests-core",
    group: "tests",
    text: "Tests cover the logic most likely to be wrong, and they pass with one command.",
    weight: 6,
  },
  {
    id: "g-tests-named",
    group: "tests",
    text: "Test names describe behaviour, so a reviewer can read them as a spec.",
    weight: 2,
  },
  {
    id: "g-readme-run",
    group: "readme and setup",
    text: "README has exact run steps that work on a clean machine.",
    weight: 7,
  },
  {
    id: "g-readme-decisions",
    group: "readme and setup",
    text: "README states assumptions, trade-offs and what you would do with more time.",
    weight: 6,
  },
  {
    id: "g-env-example",
    group: "readme and setup",
    text: "Config is documented: an example env file lists every variable.",
    weight: 3,
  },
  {
    id: "g-no-secrets",
    group: "security",
    text: "No keys, tokens or passwords in the repo or in its history.",
    weight: 8,
  },
  {
    id: "g-validate",
    group: "security",
    text: "Input is validated where it enters the system, not only in the UI.",
    weight: 4,
  },
  {
    id: "g-labels",
    group: "accessibility",
    text: "Inputs have labels and the whole flow works with a keyboard.",
    weight: 4,
  },
  {
    id: "g-semantic",
    group: "accessibility",
    text: "Buttons are buttons, links are links, and focus is visible.",
    weight: 2,
  },
  {
    id: "g-all-deliverables",
    group: "deliverables",
    text: "Every deliverable the brief lists is in the submission, in the format asked.",
    weight: 10,
  },
  {
    id: "g-on-time",
    group: "deliverables",
    text: "Submitted inside the time limit, or the overrun is stated honestly.",
    weight: 4,
  },
  {
    id: "g-fresh-check",
    group: "deliverables",
    text: "You opened the submitted link or repo logged out, as the reviewer will.",
    weight: 3,
  },
];

export const EXPLAIN: ExplainQuestion[] = [
  {
    id: "g-walk",
    question: "Walk me through what happens from the first user action to the result on screen.",
    covers:
      "The real path through your code, file by file, in order. Where data is fetched, transformed and rendered. No hand-waving over a layer you did not write yourself.",
  },
  {
    id: "g-hardest",
    question: "What was the hardest part, and what did you try first that did not work?",
    covers:
      "A specific problem, the first approach, why it failed and what you changed. Shows how you debug, not only what you shipped.",
  },
  {
    id: "g-cut",
    question: "What did you leave out, and why that and not something else?",
    covers:
      "The things you cut, the time each would have cost, and why the things you kept mattered more for this brief.",
  },
  {
    id: "g-more-time",
    question: "With another day, what would you change first?",
    covers:
      "One or two concrete items ranked by risk or user impact, not a wish list. Bonus if it is a weakness you already wrote in the README.",
  },
  {
    id: "g-scale",
    question: "What breaks first if this gets 100 times the data or traffic?",
    covers:
      "The actual first bottleneck in your design (an unindexed query, a list rendered whole, a call per item) and the smallest fix for it.",
  },
  {
    id: "g-test-choice",
    question: "Why did you test what you tested?",
    covers:
      "You picked the logic with the most ways to be wrong. What is not tested and how you checked it by hand instead.",
  },
  {
    id: "g-dependency",
    question: "Pick one dependency you added. Why that one, and what would it take to remove it?",
    covers:
      "What it does for you, what you considered instead, its size or maintenance cost, and how much code you would write without it.",
  },
  {
    id: "g-bug",
    question: "Where is a bug most likely hiding in this submission?",
    covers:
      "An honest pointer to the least tested or most rushed part. Reviewers trust candidates who know where their own code is weak.",
  },
];

export const TRAPS: Record<string, Trap> = {
  "committed-key": {
    id: "committed-key",
    text: "An API key or secret is committed, or sits in an earlier commit.",
    fix: "Read the key from an env variable, commit an example env file, and check the history too. Deleting the file in a later commit does not remove it. If it leaked, rotate the key.",
  },
  "no-run-steps": {
    id: "no-run-steps",
    text: "The README does not say how to run the project.",
    fix: "Write the exact commands, then follow them yourself in a fresh clone.",
  },
  "no-states": {
    id: "no-states",
    text: "No loading or error states: the screen is blank or frozen while a request runs or after it fails.",
    fix: "Give every request three visible outcomes: loading, failed, done.",
  },
  "no-cancel": {
    id: "no-cancel",
    text: "Requests fire on every keystroke and an old response can overwrite a newer one.",
    fix: "Debounce the input and cancel or ignore stale requests (AbortController, or compare a request id).",
  },
  "one-commit": {
    id: "one-commit",
    text: "The whole project lands in one commit.",
    fix: "Commit as you finish each piece. Reviewers read the history to see how you work.",
  },
  "missing-deliverable": {
    id: "missing-deliverable",
    text: "A listed deliverable is missing or in the wrong format.",
    fix: "Copy the deliverables list into a checklist before you start and tick it before you send.",
  },
  "silent-cut": {
    id: "silent-cut",
    text: "A requirement was dropped without saying so.",
    fix: "List what you cut and why in the README. A stated cut reads as a decision, a silent one reads as a miss.",
  },
  "works-on-my-machine": {
    id: "works-on-my-machine",
    text: "It runs only with your local setup: an unlisted env variable, a global tool, a seeded database.",
    fix: "Clone into an empty folder and run it from the README alone.",
  },
  "no-tests": {
    id: "no-tests",
    text: "No tests at all, with no explanation.",
    fix: "Write a few tests for the logic that can be wrong. If time ran out, say what you would test first.",
  },
  overbuilt: {
    id: "overbuilt",
    text: "Extra features nobody asked for while a core requirement is half done.",
    fix: "Finish what is asked first. Put extras in a 'next steps' list instead of the code.",
  },
};

// Generic decisions for pasted briefs, picked by topic.
export type Topic =
  | "auth"
  | "payments"
  | "search"
  | "external-api"
  | "forms"
  | "lists"
  | "database"
  | "deployment";

export const TOPIC_LABEL: Record<Topic, string> = {
  auth: "authentication",
  payments: "payments",
  search: "search",
  "external-api": "external API",
  forms: "forms",
  lists: "lists and filters",
  database: "database",
  deployment: "deployment",
};

export const BASE_DECISIONS: Decision[] = [
  {
    id: "g-first-hour",
    question: "What do you build first?",
    options: [
      {
        id: "skeleton",
        label: "A thin version of the whole flow, then deepen",
        when: "The brief describes a flow with several steps and you are not sure you will finish.",
        cost: "Early code is rough and you must come back to every part.",
        signals: "You manage risk: there is always something that works to submit.",
        edge: "If you never come back, every part stays shallow. Decide which two parts get depth.",
      },
      {
        id: "core-deep",
        label: "The hardest or most valued part, done properly",
        when: "The brief says which part is judged, or one part carries most of the risk.",
        cost: "The rest may be missing at the deadline.",
        signals: "You read the criteria and put time where the points are.",
        edge: "A deep feature inside an app that does not start is worth little. Keep the app runnable.",
      },
      {
        id: "setup-first",
        label: "Tooling, CI and project structure first",
        when: "Multi-day work where you will pay the setup back, or a devops-leaning role.",
        cost: "Hours pass with nothing a reviewer can click.",
        signals: "Care for foundations. In a short test it can read as avoiding the problem.",
        edge: "In a 2 hour test, anything beyond the framework's default scaffold is probably too much.",
      },
    ],
    followUp:
      "At the halfway point you are behind. What is the first thing you drop, and what do you write about it?",
  },
  {
    id: "g-tests",
    question: "How much testing fits in the time limit?",
    options: [
      {
        id: "logic-only",
        label: "Unit tests for the pure logic only",
        when: "Short limits. The logic (parsing, pricing, validation, state transitions) is where bugs hide.",
        cost: "Wiring between layers is unchecked by tests.",
        signals: "You know where tests pay off and can say why.",
        edge: "Only works if the logic is separated from the framework. That separation is itself a plus.",
      },
      {
        id: "one-e2e",
        label: "One end-to-end test of the main flow, plus a few unit tests",
        when: "Multi-day briefs with a clear flow such as sign in, add, pay.",
        cost: "End-to-end setup can eat an hour and be flaky on CI.",
        signals: "You protect the thing the reviewer will click first.",
        edge: "A flaky test in CI is worse than none. Keep it to one stable path.",
      },
      {
        id: "none-stated",
        label: "No tests, with a written test plan in the README",
        when: "Very short limits where the brief says tests are not judged.",
        cost: "You lose points wherever tests are an unstated expectation, which is common.",
        signals: "Honest, but most reviewers still mark it down.",
        edge: "If the brief mentions best practices at all, assume tests count.",
      },
    ],
    followUp:
      "Name the one test you would write if you could only write one, and say what bug it would catch.",
  },
  {
    id: "g-deps",
    question: "Libraries or hand-written code for the main problem?",
    options: [
      {
        id: "library",
        label: "Use a well-known library",
        when: "The problem is solved and not the point of the test (routing, dates, data fetching, validation).",
        cost: "You must be able to explain what it does for you and what it costs.",
        signals: "Pragmatic, as long as the library is not doing the part being judged.",
        edge: "If the brief tests exactly what the library does, using it hides the skill they want to see.",
      },
      {
        id: "by-hand",
        label: "Write it yourself",
        when: "The brief judges fundamentals, or the hand-written version is under about 50 lines.",
        cost: "Time, and edge cases the library already handles.",
        signals: "You understand the mechanics. Risky if it turns into a half-built framework.",
        edge: "State in the README which library you would use in production and why you did not here.",
      },
    ],
    followUp:
      "What does the reviewer learn about you from that choice that they would not learn from the other one?",
  },
  {
    id: "g-ai",
    question: "How do you use AI tools on this, given the brief's policy?",
    options: [
      {
        id: "follow-policy",
        label: "Exactly as the policy states, and say so in the README",
        when: "Always the baseline. If the policy is silent, ask or state your assumption.",
        cost: "None, if you can explain every line.",
        signals: "You read the rules and you are straight about your process.",
        edge: "If logs are requested, start saving them from the first prompt. You cannot rebuild them later.",
      },
      {
        id: "none",
        label: "No AI at all",
        when: "The policy forbids it, or you want the practice of doing it unaided.",
        cost: "Slower. If AI use is encouraged, you skip something they want to assess.",
        signals: "Fine when allowed either way. Odd when the brief asks to see how you use AI.",
        edge: "Autocomplete in your editor may count as AI under a strict policy. Check.",
      },
    ],
    followUp:
      "Pick the part of your code you understand least. Explain it line by line. If you cannot, what do you do before submitting?",
  },
];

export const TOPIC_DECISIONS: Record<Topic, Decision> = {
  auth: {
    id: "t-auth",
    question: "How do you keep a user signed in?",
    options: [
      {
        id: "session-cookie",
        label: "Server session with an httpOnly cookie",
        when: "You have a backend on the same site as the frontend.",
        cost: "Needs a session store and CSRF protection for state-changing requests.",
        signals: "You know the default that is hard to get wrong.",
        edge: "Cross-site frontends and backends need SameSite and CORS credentials set up correctly, which trips people on free hosting.",
      },
      {
        id: "jwt-header",
        label: "JWT sent in a header, kept in memory or storage",
        when: "Separate API consumed by several clients, or the brief asks for token auth.",
        cost: "Revocation and refresh are your problem. A token in localStorage is readable by any injected script.",
        signals: "Fine if you can explain expiry, refresh and where the token lives.",
        edge: "A long-lived token with no revocation is the usual finding.",
      },
      {
        id: "provider",
        label: "A hosted auth provider or library",
        when: "Auth is required but not what is being judged.",
        cost: "Setup time, a dependency, and less to show about your own understanding.",
        signals: "Pragmatic. Be ready to explain what the provider does under the hood.",
        edge: "Free tiers and callback URLs must work on the deployed site, not only on localhost.",
      },
    ],
    followUp:
      "A user's token or cookie is stolen. What can the thief do, for how long, and how would you cut that down?",
  },
  payments: {
    id: "t-payments",
    question: "How real is the payment step?",
    options: [
      {
        id: "simulated",
        label: "Simulated: a fake pay endpoint that succeeds or fails",
        when: "The brief allows it and time is short.",
        cost: "No proof you can work with a real provider.",
        signals: "Good if the order state machine around it is correct (pending, paid, failed).",
        edge: "Still model failure and double submit. A simulated payment that always succeeds hides the hard parts.",
      },
      {
        id: "test-mode",
        label: "A provider's test mode with a webhook",
        when: "Multi-day brief and payments are central to the product.",
        cost: "Webhook endpoint, signature check, and a deployed URL the provider can reach.",
        signals:
          "You know the payment confirmation comes from the provider, not from the browser redirect.",
        edge: "Webhooks can arrive twice or before the redirect. Fulfilment must be idempotent.",
      },
    ],
    followUp:
      "The user pays, then closes the tab before your success page loads. How does the order still end up fulfilled exactly once?",
  },
  search: {
    id: "t-search",
    question: "Where does search run?",
    options: [
      {
        id: "client",
        label: "In the browser over data already loaded",
        when: "Small, bounded data set (hundreds of rows).",
        cost: "Does not scale and ships the whole data set to the client.",
        signals: "Sensible for small data if you state the limit.",
        edge: "Say at what size you would move it to the server.",
      },
      {
        id: "db",
        label: "In the database (LIKE, full text or trigram index)",
        when: "You already have a SQL database and need real filtering and paging.",
        cost: "Index setup and some query tuning.",
        signals: "You can get a lot from tools you already run.",
        edge: "A leading-wildcard LIKE cannot use a normal index. Know what your query plan does.",
      },
      {
        id: "engine",
        label: "A dedicated search engine",
        when: "Typo tolerance and ranking are core requirements and you have days.",
        cost: "Another service to run, deploy and keep in sync.",
        signals:
          "Strong if it works on the deployed site. Heavy if it is the reason other parts are missing.",
        edge: "Free hosting for a second service may sleep or not exist.",
      },
    ],
    followUp:
      "A user types fast. How many requests do you send, and how do you make sure the results shown match the latest text?",
  },
  "external-api": {
    id: "t-external-api",
    question: "How do you call the external API?",
    options: [
      {
        id: "direct",
        label: "Straight from the browser",
        when: "The API allows browser calls (CORS) and needs no secret, or the brief is frontend only.",
        cost: "Any key you use is visible to every visitor.",
        signals:
          "Acceptable if you say plainly that the key is exposed and what you would do in production.",
        edge: "Free quotas run out fast if you call on every keystroke.",
      },
      {
        id: "proxy",
        label: "Through your own small backend or serverless function",
        when: "The key must stay secret, or you want caching and rate limiting.",
        cost: "More to build and deploy.",
        signals: "You understand what can and cannot be hidden in a frontend.",
        edge: "An open proxy is its own leak. Restrict what it forwards.",
      },
    ],
    followUp:
      "The API is slow, then returns a 429, then returns a shape you did not expect. What does the user see in each case?",
  },
  forms: {
    id: "t-forms",
    question: "Where does validation live?",
    options: [
      {
        id: "both",
        label: "Shared rules, checked in the UI and again on the server",
        when: "There is a backend. This is the default.",
        cost: "A schema to maintain, or duplication if the stacks differ.",
        signals: "You know the UI check is for the user and the server check is for safety.",
        edge: "Error messages from the server need a path back to the right field.",
      },
      {
        id: "client-only",
        label: "UI only",
        when: "Frontend-only brief with no backend of your own.",
        cost: "Nothing stops bad data if a backend appears later.",
        signals: "Fine for the scope if you note it.",
        edge: "Native validation attributes get you far for little code.",
      },
    ],
    followUp: "When exactly does an error appear: on every keystroke, on blur, or on submit? Why?",
  },
  lists: {
    id: "t-lists",
    question: "Where does list state (filters, sort, page) live?",
    options: [
      {
        id: "url",
        label: "In the URL query string",
        when: "Users would want to share, reload or go back to a filtered view.",
        cost: "Parsing and syncing code, and care with history entries.",
        signals: "You think about the back button and shareable links.",
        edge: "Decide push versus replace so typing in a filter does not flood the history.",
      },
      {
        id: "component",
        label: "In component state",
        when: "Throwaway views, or a 2 hour limit.",
        cost: "Reload loses everything.",
        signals: "Fine when short on time. Mention the URL as the next step.",
        edge: "Filter plus pagination needs a reset to page one when filters change.",
      },
    ],
    followUp:
      "The list has 50,000 rows. What changes in your approach, on the server and in the browser?",
  },
  database: {
    id: "t-database",
    question: "Which storage do you pick?",
    options: [
      {
        id: "relational",
        label: "A relational database (Postgres, SQLite, MySQL)",
        when: "Data has relations and you need constraints or transactions.",
        cost: "Schema and migrations to write.",
        signals: "A safe default that shows you can model data.",
        edge: "SQLite is the least setup for a reviewer. Hosted Postgres free tiers may pause when idle.",
      },
      {
        id: "document",
        label: "A document store",
        when: "Data is nested, read whole, and has few relations.",
        cost: "Integrity checks move into your code.",
        signals: "Fine with a reason. Weak if chosen only out of habit.",
        edge: "Anything involving money or stock usually wants transactions.",
      },
      {
        id: "memory",
        label: "In memory or a JSON file",
        when: "The brief says persistence is not judged, or the limit is a few hours.",
        cost: "Data is lost on restart and concurrent writes are unsafe.",
        signals: "Good focus if stated. Put it behind an interface so a real store can replace it.",
        edge: "Serverless hosts do not keep memory or files between requests.",
      },
    ],
    followUp: "Show me one constraint or index in your schema and the bug it prevents.",
  },
  deployment: {
    id: "t-deployment",
    question: "Where do you deploy, and when?",
    options: [
      {
        id: "early",
        label: "Deploy an empty app on day one, then keep it deploying",
        when: "A public URL is a required deliverable.",
        cost: "Some time up front before any feature exists.",
        signals: "You remove the biggest last-minute risk first.",
        edge: "Free tiers sleep. Know the cold-start time and warn the reviewer in the README.",
      },
      {
        id: "late",
        label: "Deploy at the end",
        when: "The URL is optional and the limit is short.",
        cost: "Environment differences show up when there is no time left.",
        signals: "Neutral if it works. Costly if it fails.",
        edge: "Leave at least an hour, because environment variables, build commands and CORS all tend to fail on the first deploy.",
      },
    ],
    followUp:
      "The reviewer opens your link three days after you submit and gets an error. What are the likely causes on a free tier, and what did you do about each?",
  },
};

/**
 * Merge the shared rubric, explain questions and chosen trap pools into a brief's own content.
 * @param src - the brief as written, before pools are added
 * @returns the complete Brief
 */
export const define = (src: BriefSource): Brief => {
  const { poolTraps = [], rubric = [], explain = [], ...rest } = src;
  return {
    ...rest,
    traps: [...src.traps, ...poolTraps.map((id) => TRAPS[id]).filter(Boolean)],
    rubric: [...rubric, ...RUBRIC],
    explain: [...explain, ...EXPLAIN],
  };
};
