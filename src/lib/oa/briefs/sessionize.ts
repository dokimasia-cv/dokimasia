/**
 * @file src/lib/oa/briefs/sessionize.ts
 * @desc Take-home brief: sessionising web access logs and computing session analytics
 *       with a distributed data framework.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { define } from "../pools";

export const sessionize = define({
  id: "sessionize-access-logs",
  title: "Sessionise web access logs",
  track: "data",
  level: "mid",
  timeLimit: 360,
  timeLabel: "about 6 hours (no stated limit)",
  summary:
    "Given a real load balancer access log, group requests into visitor sessions by IP with an inactivity window, then compute session analytics using a distributed data framework.",
  stack: [
    "A distributed processing framework is required (Spark or similar)",
    "Any libraries, as long as you can explain them",
  ],
  sections: [
    {
      heading: "Goal",
      body: "Turn raw access log lines into sessions and answer a few questions about them. The data is real and messy.",
    },
    {
      heading: "Tasks",
      items: [
        "Sessionise the log: group hits from the same IP into sessions using a time window. Fifteen minutes is suggested. You may choose another and justify it.",
        "Average session duration.",
        "Unique URL visits per session.",
        "The most engaged visitors: the IPs with the longest sessions.",
      ],
    },
    {
      heading: "Notes from the brief",
      items: [
        "An IP address does not identify a person. Say how that limits your results.",
        "It is not pass or fail. Describing what was hard counts.",
        "A separate optional section asks for predictions, such as expected load and session length. It is meant for machine learning applicants.",
      ],
    },
  ],
  deliverables: [
    "Your own repository with code and results",
    "Readable notes, in the code or beside it",
  ],
  criteria: [
    "How you handle an unfamiliar framework",
    "How you handle messy real data",
    "Understanding of the transformations you use",
    "Your account of the difficulties",
  ],
  aiPolicy:
    "Not stated. Libraries are allowed if you can explain them, and the same standard is the safe reading for AI help.",
  sourcePattern:
    'A data engineering take-home of the "consume a provided dataset and reshape it" kind. Rewritten as a pattern.',
  scopeNote:
    "Four questions, one dataset. The grading is on definitions and data handling. Each number you report needs its definition next to it.",
  ambiguities: [
    {
      id: "window",
      question:
        "Is the window a gap of inactivity between consecutive hits, or a fixed length measured from the session's first hit?",
      why: "They produce different sessions. A visitor clicking every 10 minutes for two hours is one session under the first reading and many under the second.",
      strong:
        "Picks inactivity gap (the usual meaning of a web session), says so, and can show how the count would change under the other.",
    },
    {
      id: "url",
      question: "What is a unique URL: with or without the query string, method and host?",
      why: "Query strings with tracking parameters inflate uniqueness.",
      strong: "States the normalisation used and reports how much it changes the numbers.",
    },
    {
      id: "single-hit",
      question: "What is the duration of a session with one hit?",
      why: "It is zero by subtraction. Including those pulls the average far down.",
      strong:
        "Reports the average both with and without single-hit sessions, or picks one and explains.",
    },
    {
      id: "timestamp",
      question: "Which timestamp orders the hits, and in which zone?",
      why: "Logs may carry more than one time field. Parsing with the wrong zone or precision reorders events.",
      strong:
        "Reads the log format's documentation, parses to an absolute instant, and checks min and max against expectations.",
    },
    {
      id: "client-id",
      question: "Is the client field an IP alone or IP and port?",
      why: "If the port is kept, each connection looks like a different visitor.",
      strong: "Inspects sample lines, strips the port if present, and notes it.",
    },
    {
      id: "bad-lines",
      question: "What happens to lines that do not parse?",
      why: "Real logs have malformed rows. Silently dropping them hides how much data was lost.",
      strong: "Counts and reports rejected lines, with a few examples.",
    },
    {
      id: "output",
      question: "In what form are the results delivered?",
      why: '"Code and results" could mean files, a notebook or printed tables.',
      strong: "Small result files or tables in the README, plus one command that reproduces them.",
    },
  ],
  scope: [
    {
      id: "parse",
      feature: "Parser for the log format with a rejected-line count, tested on awkward lines",
      hours: 1.25,
      tier: "must",
      why: "Everything downstream is wrong if the columns are.",
    },
    {
      id: "sessions",
      feature: "Sessionisation by inactivity gap, tested on a small hand-built example",
      hours: 1.25,
      tier: "must",
      why: "The core transformation.",
    },
    {
      id: "metrics",
      feature: "The three analytics, each with its definition stated",
      hours: 1,
      tier: "must",
      why: "The tasks.",
    },
    {
      id: "run",
      feature: "One command to run locally on the provided file, with results saved",
      hours: 0.5,
      tier: "must",
      why: "The reviewer must be able to reproduce your numbers.",
    },
    {
      id: "notes",
      feature: "Notes: definitions, limits of IP as identity, difficulties",
      hours: 0.5,
      tier: "must",
      why: "Asked for directly and part of the grading.",
    },
    {
      id: "sanity",
      feature: "Sanity checks on results: totals, distribution, extremes",
      hours: 0.5,
      tier: "must",
      why: "A longest session of several days usually means a bug or a bot. Look before you report.",
    },
    {
      id: "skew",
      feature: "Look at skew: a few IPs with huge hit counts",
      hours: 0.5,
      tier: "should",
      why: "Shows you understand how the framework executes, and it affects the results too.",
    },
    {
      id: "window-compare",
      feature: "Compare results for two window sizes",
      hours: 0.5,
      tier: "should",
      why: "Backs the justification the brief invites.",
    },
    {
      id: "cluster",
      feature: "Cluster deployment, orchestration, a dashboard",
      hours: 2,
      tier: "cut",
      why: "Local mode on one file is enough. Nobody asked.",
    },
    {
      id: "ml",
      feature: "Prediction tasks from the optional section",
      hours: 3,
      tier: "cut",
      why: "A separate track. Skip unless you are applying for it.",
    },
  ],
  decisions: [
    {
      id: "window-def",
      question: "How do you define a session boundary?",
      options: [
        {
          id: "gap",
          label:
            "Inactivity gap: a new session starts when the time since the same IP's previous hit exceeds the window",
          when: "The common definition in web analytics.",
          cost: "Sessions can be arbitrarily long if hits keep coming, such as bots and monitors.",
          signals: "You know the domain convention and state it.",
          edge: "Is a gap of exactly the window length inside or outside? Decide and test.",
        },
        {
          id: "fixed",
          label: "Fixed window: a session lasts at most the window length from its first hit",
          when: "You want bounded sessions, or you read the brief that way.",
          cost: "Splits continuous activity at arbitrary points.",
          signals: "Acceptable with justification. Unstated, it looks like a misreading.",
          edge: "Tumbling time buckets from the framework's built-in window function are a third thing again: they cut on clock boundaries, not on the visitor's first hit.",
        },
      ],
      followUp:
        "An IP has hits at minute 0, 10, 20, 30 and 50 with a 15 minute window. How many sessions, and how long is each, under your definition?",
    },
    {
      id: "session-impl",
      question: "How do you compute sessions in the framework?",
      options: [
        {
          id: "window-fn",
          label:
            "Window functions: partition by IP, order by time, previous timestamp with lag, flag new sessions, running sum for a session id",
          when: "The standard approach in SQL or data frames.",
          cost: "A sort per IP. Heavy IPs make large partitions.",
          signals:
            "You can express a stateful idea with relational operations and explain each step.",
          edge: "The running sum needs a defined ordering. Ties in timestamp need a tiebreaker to be deterministic.",
        },
        {
          id: "group-fold",
          label: "Group hits by IP and fold over each sorted list in user code",
          when: "The logic is easier to write as a loop, or the API lacks window functions.",
          cost: "All hits of one IP in memory on one worker.",
          signals: "Fine for this data size. Mention the memory risk for heavy keys.",
          edge: "A single IP with millions of hits can fail the job.",
        },
        {
          id: "builtin-session",
          label: "The framework's built-in session window, if it has one",
          when: "Your framework version offers it and you verified its semantics.",
          cost: "You must confirm its gap semantics match your definition.",
          signals: "Good tool knowledge, as long as you can explain what it does inside.",
          edge: "Check the documentation for how it handles the boundary and late data. Do not assume.",
        },
      ],
      followUp:
        "Explain what the cluster does, stage by stage, when your sessionisation runs. Where is the shuffle?",
    },
    {
      id: "parsing",
      question: "How do you parse the log lines?",
      options: [
        {
          id: "regex",
          label:
            "One anchored regular expression that understands quoted fields, with unparsed lines counted",
          when: "The format has quoted fields that contain spaces, which is typical for access logs.",
          cost: "A long pattern to get right and document.",
          signals: "You looked at the data before splitting it.",
          edge: "Quoted fields can contain escaped quotes. Test with a user agent that has them.",
        },
        {
          id: "csv-reader",
          label: "The framework's delimited reader with space as separator and quote handling",
          when: "The format happens to be regular enough.",
          cost: "Less control over malformed lines, which may be dropped or nulled silently depending on the mode.",
          signals: "Pragmatic if you check the reader's handling of bad rows.",
          edge: "Compare row counts in and out.",
        },
        {
          id: "split",
          label: "Split each line on spaces",
          when: "Never for logs with quoted request and user agent fields.",
          cost: "Columns shift on every line with a space inside quotes.",
          signals: "The most common error on this brief.",
          edge: "It appears to work if you only read the first few columns.",
        },
      ],
      followUp: "How many lines did not parse, and what did they look like?",
    },
    {
      id: "report",
      question: "How do you report the average session duration?",
      options: [
        {
          id: "both",
          label: "Report it with and without single-hit sessions, plus the median",
          when: "The distribution is skewed, which session data nearly always is.",
          cost: "Three numbers to explain.",
          signals: "You understand that a mean alone misleads here.",
          edge: "State the share of single-hit sessions so the reader can judge.",
        },
        {
          id: "mean-only",
          label: "A single mean over all sessions",
          when: "Only with the definition and the caveat written next to it.",
          cost: "Dominated by zeros and by a few very long sessions.",
          signals: "Answers the literal question. Thin on understanding.",
          edge: "A reviewer will ask why it is so low.",
        },
      ],
      followUp:
        "Your longest session is many hours. Is that a person? How would you find out from the data you have?",
    },
  ],
  traps: [
    {
      id: "space-split",
      text: "Lines are split on whitespace, so quoted fields break the columns.",
      fix: "Parse with quote awareness and verify on lines with long user agents.",
    },
    {
      id: "fixed-vs-gap",
      text: "Fixed time buckets are used where an inactivity gap was meant, without saying so.",
      fix: "Choose a definition, write it down, test it on a hand-made example.",
    },
    {
      id: "port-in-ip",
      text: "The client port is left attached to the IP, so one visitor becomes many.",
      fix: "Inspect the field and normalise it.",
    },
    {
      id: "dropped-silently",
      text: "Malformed lines vanish without a count.",
      fix: "Report rows in, rows parsed, rows rejected.",
    },
    {
      id: "no-definitions",
      text: "Numbers are reported without definitions: which URL form, which sessions counted.",
      fix: "Put the definition beside every metric.",
    },
    {
      id: "ip-is-user",
      text: "Results speak of users, with no note that an IP can be many people or one person many IPs.",
      fix: "The brief asks for this limitation. Write the paragraph.",
    },
    {
      id: "collect-driver",
      text: "All data is collected to the driver and processed in plain local code.",
      fix: "The task requires the distributed framework's transformations. Keep the work in them.",
    },
  ],
  poolTraps: ["no-run-steps", "works-on-my-machine", "no-tests"],
  rubric: [
    {
      id: "s-parse",
      group: "correctness",
      text: "Parsed row counts are reported, and lines with spaces inside quoted fields parse correctly in a test.",
      weight: 8,
    },
    {
      id: "s-session-test",
      group: "tests",
      text: "Sessionisation is tested on a small hand-built input, including the boundary case.",
      weight: 8,
    },
    {
      id: "s-defs",
      group: "readme and setup",
      text: "Every reported metric has its definition and caveats written next to it.",
      weight: 8,
    },
    {
      id: "s-repro",
      group: "deliverables",
      text: "One documented command reproduces the result files from the raw log.",
      weight: 6,
    },
  ],
  explain: [
    {
      id: "s-plan",
      question: "Walk through the execution plan of your job. Which steps shuffle data, and why?",
      covers:
        "Narrow and wide transformations in your pipeline, the partitioning key, and where a sort happens.",
    },
    {
      id: "s-skew",
      question:
        "One IP produces a large share of all hits. What does that do to your job, and to your results?",
      covers:
        "A large partition or group for that key, the memory or time effect, and whether that IP is a bot that distorts the engagement ranking.",
    },
    {
      id: "s-window",
      question: "Why your window length, and how sensitive are the results to it?",
      covers: "The chosen value, the convention behind it, and ideally numbers for a second value.",
    },
  ],
});
