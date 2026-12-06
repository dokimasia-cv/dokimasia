/**
 * @file src/lib/oa/briefs/toll.ts
 * @desc Practice brief: inherit a buggy toll fee calculator, make it callable, fix it and
 *       tidy it within four hours.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { define } from "../pools";

export const toll = define({
  id: "toll-calculator-fix",
  title: "Inherit and fix a toll fee calculator",
  track: "backend",
  level: "junior",
  timeLimit: 240,
  timeLabel: "4 hours",
  summary:
    "A colleague left a half-finished, buggy calculator for a city's road toll. Give it an entry point, find and fix the bugs, and leave the code in a state you would approve.",
  stack: [
    "Starter code is offered in several languages, any language is allowed",
    "An HTTP entry point is preferred",
  ],
  sections: [
    {
      heading: "Goal",
      body: "You take over unfinished code that computes the toll a vehicle owes for its passes through toll stations. It has bugs and no way to call it from outside. Make it callable, correct and tidy inside the time box.",
    },
    {
      heading: "Rules of the toll",
      items: [
        "The fee for one pass depends on the time of day, from a table of time ranges.",
        "There is a maximum total per vehicle per day.",
        "Several passes within 60 minutes are charged once, at the highest fee among them.",
        "No fee on weekends, public holidays, the day before a public holiday, and for one whole month in summer.",
        "Some vehicle categories never pay.",
        "You may limit the solution to a single calendar year.",
      ],
    },
    {
      heading: "Tasks",
      items: [
        "Add an entry point, ideally over HTTP.",
        "Find and fix the bugs in the inherited code.",
        "Improve the structure.",
        "Bonus: move the rules out of the code so another city could use the app with its own rules.",
      ],
    },
    {
      heading: "Note from the brief",
      body: "A list of sample timestamps comes with the task. You decide what to do with it.",
    },
  ],
  deliverables: [
    "The code as an archive, with personal information removed",
    "Notes on what you focused on and what remains to be done",
  ],
  criteria: [
    "How you prioritise inside the time box",
    "A solution you would approve in review yourself",
    "Written record of what you skipped and why",
  ],
  aiPolicy:
    "Not stated. Ask, or state what you used. Either way you will be asked to explain each bug you fixed.",
  sourcePattern:
    'A four hour backend exercise of the "inherit and fix" kind, built around a time-based fee rule. Rewritten as a pattern.',
  scopeNote:
    "The brief grades prioritisation and asks for notes on what you skipped. Four hours will not cover every rule, a full refactor and the bonus. Choosing is the test.",
  ambiguities: [
    {
      id: "window",
      question:
        "How does the 60-minute rule group passes: every pass compared with the first of the day, or a new window starting at the first pass outside the previous window?",
      why: "The two readings give different totals for three passes spread over 90 minutes. Inherited code often implements the wrong one.",
      strong:
        "Writes the chosen reading down with a worked example, and tests exactly that example.",
    },
    {
      id: "sorted",
      question: "Are the input timestamps sorted, and can they span more than one day?",
      why: "The daily maximum applies per day. Unsorted input breaks any window logic that assumes order.",
      strong:
        "Sorts and groups by day inside the calculator instead of trusting the caller, and tests with shuffled, multi-day input.",
    },
    {
      id: "bounds",
      question:
        "Are the time ranges inclusive at both ends? What fee applies at exactly the boundary minute?",
      why: "Off-by-one-minute errors at range edges are the classic bug in this kind of table.",
      strong: "Tests each boundary minute on both sides.",
    },
    {
      id: "holidays",
      question:
        'Where do public holidays come from, and how is "the day before a holiday" handled when that day is itself a weekday?',
      why: "A hardcoded list for one year is allowed, but the day-before rule is easy to forget.",
      strong:
        "Keeps holidays as data for the one supported year, derives the day-before set from it, and rejects or flags dates outside that year.",
    },
    {
      id: "timezone",
      question: "In which time zone are the timestamps, and what does the API accept?",
      why: "A UTC timestamp parsed as local time shifts passes into the wrong fee range.",
      strong: "States one zone for input and calculation and parses explicitly.",
    },
    {
      id: "api-shape",
      question: "What should the HTTP entry point accept and return?",
      why: "Nothing is specified. Total only, or per-day breakdown?",
      strong:
        "One small endpoint: vehicle type and a list of timestamps in, total and per-day amounts out, with clear validation errors.",
    },
  ],
  scope: [
    {
      id: "tests-first",
      feature: "Characterisation tests from the sample timestamps and the rule list",
      hours: 0.75,
      tier: "must",
      why: "You cannot find the bugs or prove a fix without them.",
    },
    {
      id: "bugs",
      feature: "Fix the window, boundary, daily cap and free-day bugs",
      hours: 1,
      tier: "must",
      why: "The core task.",
    },
    {
      id: "entry",
      feature: "HTTP entry point with input validation",
      hours: 0.5,
      tier: "must",
      why: "Asked for directly.",
    },
    {
      id: "refactor",
      feature: "Restructure: separate rules, date logic and transport",
      hours: 0.75,
      tier: "must",
      why: "Asked for directly. Do it after tests are green, in small steps.",
    },
    {
      id: "notes",
      feature: "Notes: focus, bugs found, what remains",
      hours: 0.25,
      tier: "must",
      why: "A stated deliverable and a stated criterion.",
    },
    {
      id: "multi-day",
      feature: "Multi-day and unsorted input",
      hours: 0.4,
      tier: "should",
      why: "Likely in real use and cheap once passes are grouped by day.",
    },
    {
      id: "config",
      feature: "Bonus: rules loaded from configuration for other cities",
      hours: 1.25,
      tier: "cut",
      why: "A bonus. Worth a design note, not at the cost of correctness.",
    },
    {
      id: "all-years",
      feature: "Holiday calculation for any year",
      hours: 0.75,
      tier: "cut",
      why: "The brief lets you limit the year.",
    },
    {
      id: "docker-ci",
      feature: "Container, CI pipeline, API documentation site",
      hours: 0.75,
      tier: "cut",
      why: "Nobody asked, and the archive is sent by email.",
    },
  ],
  decisions: [
    {
      id: "order",
      question: "In what order do you work on inherited buggy code?",
      options: [
        {
          id: "tests-then-fix",
          label: "Pin current behaviour with tests, fix bugs, then refactor",
          when: "Almost always with unknown code.",
          cost: "The first 45 minutes produce no visible change.",
          signals: "You change code you can verify. Each fix has a failing test before it.",
          edge: "A characterisation test can pin a bug as expected behaviour. Derive expected values from the rules, not from what the code prints.",
        },
        {
          id: "refactor-first",
          label: "Restructure first so the bugs become visible",
          when: "The code is too tangled to test at all.",
          cost: "You may move a bug into a new place and lose the ability to compare with the original.",
          signals: "Risky. Reviewers ask how you knew behaviour was unchanged.",
          edge: "If you must, extract one seam only, enough to test through.",
        },
        {
          id: "rewrite",
          label: "Rewrite from the rules",
          when: "The inherited code is tiny and you can finish with time to spare.",
          cost: "You skip the skill being tested: reading and repairing someone else's code.",
          signals:
            "Can read as avoiding the task. If you do it, list the bugs you found in the old code anyway.",
          edge: "A rewrite has its own new bugs and no history to compare against.",
        },
      ],
      followUp:
        "Name one bug you found. What was the failing input, what did the old code return, and what should it return?",
    },
    {
      id: "window-rule",
      question: "How do you implement the 60-minute single-charge rule?",
      options: [
        {
          id: "rolling",
          label:
            "Start a window at a pass, absorb later passes within 60 minutes, start a new window at the next pass outside it",
          when: "You read the rule as: each window is anchored at its own first pass.",
          cost: "Needs sorted input and careful boundary handling at exactly 60 minutes.",
          signals: "You read the rule closely and can show a three-pass example.",
          edge: "Is a pass at exactly 60 minutes inside or outside? Decide, state it, test it.",
        },
        {
          id: "first-of-day",
          label: "Compare every pass with the first pass of the day",
          when: "Only if you can argue the rule says so.",
          cost: "Passes hours apart never open a new window correctly.",
          signals:
            "This is a common inherited bug. Shipping it suggests the tests did not cover a third pass.",
          edge: "It happens to pass any test with only two passes.",
        },
        {
          id: "sliding",
          label:
            "Chain passes: a pass joins the current charge whenever any pass, charged or not, happened in the previous 60 minutes",
          when: "An alternative reading in which the window keeps sliding forward.",
          cost: "A vehicle passing every 50 minutes all day is charged once. Picking the highest fee in a long chain needs extra work.",
          signals: "Fine if you can argue the rule says so and you handle the highest-fee part.",
          edge: "Compare with the anchored version on passes at 0, 50 and 100 minutes: one charge here, two there.",
        },
      ],
      followUp:
        "Passes at 06:20, 06:50 and 07:25 on a charged day. Walk through your code and give the total.",
    },
    {
      id: "rules-data",
      question: "Where do the fee table and free days live?",
      options: [
        {
          id: "data-in-code",
          label: "As plain data structures in one module, separate from the logic",
          when: "Four hours, one city, one year.",
          cost: "Another city still needs a code change.",
          signals: "A clean seam that makes the bonus a small next step. Say so in the notes.",
          edge: "Keep amounts as integers.",
        },
        {
          id: "config-file",
          label: "In a configuration file loaded at start",
          when: "You finished the core early and want the bonus.",
          cost: "Parsing, validation and error handling for bad config.",
          signals:
            "Strong if the core is correct. Weak if bugs remain while config loading is polished.",
          edge: 'Rules like "day before a holiday" are logic, not only data. Decide how far configuration goes.',
        },
        {
          id: "inline",
          label: "Leave them as conditionals inside the function",
          when: "Not if structure is being judged.",
          cost: "Every rule change edits the algorithm.",
          signals: "The refactor task was skipped.",
          edge: "Long if-chains over time ranges are where the boundary bugs came from.",
        },
      ],
      followUp:
        "Another city charges on Saturdays and has a different cap. Which files change in your solution?",
    },
    {
      id: "entry-point",
      question: "How much entry point do you build?",
      options: [
        {
          id: "one-endpoint",
          label: "One HTTP endpoint with validation and clear errors",
          when: "The brief prefers HTTP and the time is short.",
          cost: "Framework setup, a few minutes.",
          signals: "You delivered what was asked and stopped.",
          edge: "Invalid dates, unknown vehicle types and an empty list each need a defined response.",
        },
        {
          id: "cli",
          label: "A command line entry point",
          when: "HTTP setup in your language would eat too much time.",
          cost: "Not the preferred form.",
          signals: "Acceptable with a note. The calculator must be callable either way.",
          edge: "Keep the core free of transport code so HTTP can be added in minutes.",
        },
        {
          id: "full-api",
          label: "A fuller API: persistence, vehicles, history",
          when: "Not in four hours.",
          cost: "Time taken from bug fixing.",
          signals: "Poor prioritisation, which is the first stated criterion.",
          edge: "Storage adds failure modes nobody asked you to handle.",
        },
      ],
      followUp:
        "What does your endpoint return for a timestamp outside the supported year, and why that status code?",
    },
  ],
  traps: [
    {
      id: "no-sample-tests",
      text: "The sample timestamps were never turned into tests, so bugs stayed hidden.",
      fix: "Treat provided sample data as a hint about where the bugs are.",
    },
    {
      id: "window-first",
      text: "Every pass is compared with the first pass of the day.",
      fix: "Test three passes that span more than 60 minutes.",
    },
    {
      id: "day-before",
      text: "The day before a public holiday is charged.",
      fix: "Derive it from the holiday list and test one case.",
    },
    {
      id: "cap-per-call",
      text: "The daily maximum is applied to the whole input, not per day.",
      fix: "Group passes by calendar day before applying the cap.",
    },
    {
      id: "boundary-minute",
      text: "A pass exactly on a range boundary gets the wrong fee or no fee.",
      fix: "Test the first and last minute of each range.",
    },
    {
      id: "no-notes",
      text: "No notes on what was skipped, though the brief asks for them.",
      fix: "Keep a running list while you work and tidy it at the end.",
    },
    {
      id: "personal-info",
      text: "The archive contains your name, email or git config, against the instructions.",
      fix: "Check file headers, package metadata and the .git folder before zipping.",
    },
  ],
  poolTraps: ["silent-cut", "no-run-steps", "overbuilt"],
  rubric: [
    {
      id: "t-rules",
      group: "correctness",
      text: "Each toll rule has at least one test that would fail if the rule were removed.",
      weight: 9,
    },
    {
      id: "t-bugs-listed",
      group: "readme and setup",
      text: "The notes list each bug found, with the input that showed it.",
      weight: 6,
    },
    {
      id: "t-seam",
      group: "code quality",
      text: "Fee rules, calendar logic and the HTTP layer can each be read and tested alone.",
      weight: 6,
    },
  ],
  explain: [
    {
      id: "t-bug",
      question: "Which bug took longest to find, and how did you find it?",
      covers:
        "The failing input, how you narrowed it down (a test, a debugger, reading), the cause in the old code and the fix.",
    },
    {
      id: "t-cap",
      question:
        "A vehicle passes eleven times in one day and four the next. How is the total computed?",
      covers:
        "Sort, group by day, skip free days, build windows, take the highest fee per window, sum, cap per day, then add the days.",
    },
    {
      id: "t-skip",
      question:
        "What did you choose not to do in the four hours, and what would you do first with one more?",
      covers:
        "The specific cuts from your notes, ranked, with the reason each ranked below what you did.",
    },
  ],
});
