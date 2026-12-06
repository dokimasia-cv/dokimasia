/**
 * @file src/lib/oa/briefs/trip-metrics.ts
 * @desc Practice brief: a freeform task that turns open city taxi and ride-hail trip data
 *       into planning metrics for a journey.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { define } from "../pools";

export const tripMetrics = define({
  id: "trip-metrics",
  title: "Trip metrics from open city transport data",
  track: "fullstack",
  level: "any",
  timeLimit: 180,
  timeLabel: "about 3 hours of focused work",
  summary:
    "A freeform task over a large public dataset of taxi and ride-hail trips: let a user choose a start area, an end area, a vehicle type and a time range, and return metrics that help plan a trip. The form of the product is your call.",
  stack: ["Any language and framework", "Any form: web API, web UI or command line tool"],
  sections: [
    {
      heading: "Goal",
      body: "Using a city's open trip records, build something that tells a traveller what to expect for a journey between two areas: for example typical cost and duration.",
    },
    {
      heading: "Requirements",
      items: [
        "Filter by vehicle type. The dataset has a few, such as two kinds of taxi and for-hire vehicles.",
        "Start area and end area as inputs.",
        "Filter by date or time.",
        "Return metrics that are useful for planning a trip.",
        "Well tested.",
        "Documentation to build and run it.",
      ],
    },
    {
      heading: "Notes from the brief",
      items: [
        "Quality over quantity.",
        "Write down your trade-offs, and what you would do with more time.",
        "The README should make sense to someone new to the project.",
      ],
    },
  ],
  deliverables: ["Repository on a public code host", "README aimed at a newcomer"],
  criteria: [
    "Quality over quantity",
    "Production mindset: organised, tested, documented",
    "Trade-offs and reasoning written down",
    "What you would do with more time",
  ],
  aiPolicy: "Not stated. Ask or disclose.",
  sourcePattern:
    'A freeform fullstack take-home of the "provided dataset, you choose the product" kind. Rewritten as a pattern: inspect the dataset\'s own documentation for its real columns.',
  scopeNote:
    "Three hours and a dataset far too big to load whole. Picking one form, one slice of data and a few metrics, and saying why, is the assignment.",
  ambiguities: [
    {
      id: "form",
      question: "API, UI or command line tool?",
      why: "All three are allowed. Three hours covers one done well.",
      strong:
        "Picks the form that shows their strength and fits the role, says why, and keeps the core as a library the other forms could call.",
    },
    {
      id: "data-size",
      question: "How much of the dataset do you use, and how does the reviewer get it?",
      why: "The full history is many gigabytes. A reviewer will not wait for a long download or import.",
      strong:
        "Uses a bounded slice (for example one month per vehicle type), scripts the download or ships a small pre-aggregated file, and documents the choice and its bias.",
    },
    {
      id: "areas",
      question: "How do trips map to the start and end areas the user picks?",
      why: "Trip records in datasets like this often carry zone ids, not area names, with a separate lookup table. Check the data dictionary.",
      strong: "Joins through the lookup, and handles unknown or missing zones explicitly.",
    },
    {
      id: "metrics",
      question: "Which metrics help someone plan a trip?",
      why: '"Useful" is undefined. An average fare alone hides a wide spread.',
      strong:
        "A small set with spread: median and a percentile range for duration and cost, plus the sample size so the user can judge reliability.",
    },
    {
      id: "missing-fields",
      question: "Do all vehicle types have the same fields?",
      why: "Different record types in open datasets often differ. One may lack fare fields altogether. Verify in the data dictionary.",
      strong:
        'Returns what exists for each type and says "not available" instead of zero for the rest.',
    },
    {
      id: "dirty",
      question:
        "What do you do with implausible rows: zero distance, negative fare, drop-off before pick-up, trips lasting days?",
      why: "Open data has many. They distort averages badly.",
      strong: "Filters with stated rules, counts what was removed, and prefers medians.",
    },
    {
      id: "time-filter",
      question: "What does filtering by time mean: a date range, hour of day, day of week?",
      why: "For trip planning, hour of day and weekday matter more than the calendar date.",
      strong: "Chooses the filter that serves the planning use case and explains it.",
    },
  ],
  scope: [
    {
      id: "ingest",
      feature: "Scripted ingest of a bounded data slice with cleaning rules and counts",
      hours: 0.75,
      tier: "must",
      why: "Nothing works without data, and the reviewer must be able to repeat it.",
    },
    {
      id: "query",
      feature: "Core query: areas, vehicle type and time filter in, metrics out",
      hours: 0.75,
      tier: "must",
      why: "The requirement.",
    },
    {
      id: "one-form",
      feature: "One interface (API, UI or CLI) over the core, with input validation",
      hours: 0.5,
      tier: "must",
      why: "A user has to be able to ask the question.",
    },
    {
      id: "tests",
      feature: "Tests for cleaning rules, the zone join and metric calculation on a tiny fixture",
      hours: 0.5,
      tier: "must",
      why: '"Well tested" is a requirement.',
    },
    {
      id: "readme",
      feature: "README: run steps, data choice, trade-offs, next steps",
      hours: 0.4,
      tier: "must",
      why: "Three of the four criteria are judged from this file.",
    },
    {
      id: "preagg",
      feature: "Pre-aggregation so queries answer instantly",
      hours: 0.5,
      tier: "should",
      why: "A good production step if raw queries are slow on your slice.",
    },
    {
      id: "second-form",
      feature: "A second interface, such as a UI on top of the API",
      hours: 1,
      tier: "cut",
      why: "Quantity. The brief asks for quality.",
    },
    {
      id: "full-data",
      feature: "The full multi-year dataset",
      hours: 2,
      tier: "cut",
      why: "Download time alone exceeds the limit.",
    },
    {
      id: "map",
      feature: "Maps, charts, route drawing",
      hours: 1.5,
      tier: "cut",
      why: "Attractive and not asked.",
    },
    {
      id: "deploy",
      feature: "Cloud deployment",
      hours: 0.75,
      tier: "cut",
      why: "Not a deliverable. A one-command local run is.",
    },
  ],
  decisions: [
    {
      id: "form",
      question: "Which form do you build?",
      options: [
        {
          id: "api",
          label: "An HTTP API",
          when: "Backend-leaning role, or you want clean contracts and easy tests.",
          cost: "No visual result. Needs example requests in the README.",
          signals: "Focus on data and correctness.",
          edge: "Validate inputs: unknown area, unknown vehicle type, reversed time range.",
        },
        {
          id: "cli",
          label: "A command line tool",
          when: "You want all the time for data and tests.",
          cost: "Least showy.",
          signals: "Strong focus. Good help text and exit codes show care.",
          edge: "Output should be readable by people and optionally by machines.",
        },
        {
          id: "ui",
          label: "A web UI with a thin backend",
          when: "Frontend or fullstack role where the experience matters.",
          cost: "Two parts to build in three hours, so data work gets less time.",
          signals: "Product sense, if the numbers behind it are right.",
          edge: "A polished form over wrong medians is worse than a plain correct answer.",
        },
      ],
      followUp:
        "What did the form you chose let you skip, and what would the second form reuse from your code?",
    },
    {
      id: "storage",
      question: "Where does the data live at query time?",
      options: [
        {
          id: "embedded",
          label: "An embedded analytical or SQL database file, loaded by a script",
          when: "A slice of a few million rows and no server for the reviewer to install.",
          cost: "A load step, and knowing your engine's performance on that size.",
          signals: "Zero-setup reproducibility with real SQL.",
          edge: "Check whether your engine can read the dataset's file format directly. It may save the import code.",
        },
        {
          id: "preagg-file",
          label: "Pre-aggregated summaries in a small file, built by an offline script",
          when: "The set of possible queries is small and fixed (area pairs, types, hour buckets).",
          cost: "Percentiles cannot be combined across buckets later, so the buckets must match the filters you offer.",
          signals: "Production thinking: do the heavy work once.",
          edge: "A median of medians is not the median. Say what your numbers are.",
        },
        {
          id: "server-db",
          label: "A database server in a container",
          when: "You want to show indexes and a production-like setup.",
          cost: "Setup and import time for you and for the reviewer.",
          signals: "Fine if one command brings it up with data.",
          edge: "The import can take longer than the reviewer's patience. Measure it.",
        },
      ],
      followUp:
        "How long does your most expensive query take on your slice, and what makes it that long?",
    },
    {
      id: "metric-choice",
      question: "Which statistics do you return?",
      options: [
        {
          id: "median-range",
          label: "Median plus a percentile range, with the number of trips behind them",
          when: "Skewed data with outliers, which fares and durations are.",
          cost: "Percentiles are more expensive than means and harder to pre-aggregate.",
          signals: "You know what a traveller needs: typical, and how bad it can get.",
          edge: "With very few trips, show the count and warn, or refuse.",
        },
        {
          id: "mean",
          label: "Mean only",
          when: "Only with outliers removed and a note.",
          cost: "One extreme row shifts the answer.",
          signals: 'Literal reading of "typical". Thin.',
          edge: "Compare mean and median on your slice. The gap shows why it matters.",
        },
        {
          id: "many",
          label:
            "A long list: mean, median, minimum, maximum, standard deviation, tips, tolls, speed",
          when: "Not in three hours.",
          cost: "Each one needs tests and an explanation.",
          signals: "Quantity over quality, against the brief.",
          edge: "A user planning a trip needs two or three numbers.",
        },
      ],
      followUp:
        "A user asks about a pair of areas with only four trips in your data. What do they get back?",
    },
    {
      id: "cleaning",
      question: "How do you treat implausible records?",
      options: [
        {
          id: "rules-counted",
          label: "Explicit filter rules at ingest, with a count of rows removed per rule",
          when: "Always a good default.",
          cost: "Choosing thresholds you must defend.",
          signals: "You looked at the data and can quantify what you dropped.",
          edge: "Too-strict rules remove real long trips. Report the share removed.",
        },
        {
          id: "medians-only",
          label: "Keep everything and rely on medians and percentiles",
          when: "Time is very short.",
          cost: "Percentile ranges still show nonsense at the extremes.",
          signals: "Acceptable with a note.",
          edge: "Negative durations still need removing: they are errors, not outliers.",
        },
        {
          id: "ignore",
          label: "Use the data as it comes",
          when: "Never without at least a look.",
          cost: "Results that are visibly wrong for some area pairs.",
          signals: "The messy-data part of the task was skipped.",
          edge: "A reviewer will query an airport route and notice.",
        },
      ],
      followUp:
        "Give one cleaning rule you applied, the share of rows it removed, and a reason someone might disagree with it.",
    },
  ],
  traps: [
    {
      id: "all-three",
      text: "An API, a UI and a CLI were all started and none is finished.",
      fix: "One form. The brief says quality over quantity.",
    },
    {
      id: "no-data-path",
      text: "The reviewer cannot get the data: no download script, or a multi-hour import.",
      fix: "A bounded slice and a script, timed by you.",
    },
    {
      id: "zone-join",
      text: "Area names are matched directly against trip records that only carry zone ids.",
      fix: "Read the data dictionary and join through the lookup table.",
    },
    {
      id: "zero-for-missing",
      text: "A vehicle type with no fare data shows a cost of zero.",
      fix: 'Return "not available" and say why.',
    },
    {
      id: "outliers",
      text: "Averages are skewed by impossible rows.",
      fix: "Clean with stated rules and prefer medians.",
    },
    {
      id: "no-tradeoffs",
      text: "The README has run steps but no trade-offs or next steps, which the brief asks for.",
      fix: "Use your decision log: data slice, form, metrics, cleaning.",
    },
    {
      id: "big-file-committed",
      text: "Raw data files are committed to the repository.",
      fix: "Ignore them and script the download. Commit only a tiny test fixture.",
    },
  ],
  poolTraps: ["no-tests", "no-run-steps", "overbuilt", "works-on-my-machine"],
  rubric: [
    {
      id: "m-repeat",
      group: "deliverables",
      text: "A newcomer can get data and a first answer with the README's commands in a few minutes.",
      weight: 9,
    },
    {
      id: "m-correct",
      group: "correctness",
      text: "Metrics are verified against a hand-computed result on a tiny fixture.",
      weight: 8,
    },
    {
      id: "m-missing",
      group: "correctness",
      text: "Missing fields and tiny samples are reported as such, never as zero.",
      weight: 6,
    },
    {
      id: "m-tradeoffs",
      group: "readme and setup",
      text: "README states the data slice and its bias, the form chosen, cleaning rules and next steps.",
      weight: 9,
    },
  ],
  explain: [
    {
      id: "m-query",
      question:
        "Show the query or code that produces the median duration for one area pair. How does it use the filters?",
      covers:
        "The join to areas, the filters, the percentile function, and how it performs on your slice.",
    },
    {
      id: "m-bias",
      question: "How does your choice of data slice bias the answers?",
      covers:
        "Seasonality, one month versus a year, changes in fares over time, and what a user should not conclude.",
    },
    {
      id: "m-prod",
      question: "What would make this production ready for real travellers?",
      covers:
        "Fresh data on a schedule, pre-aggregation, monitoring of data quality, and API limits.",
    },
  ],
});
