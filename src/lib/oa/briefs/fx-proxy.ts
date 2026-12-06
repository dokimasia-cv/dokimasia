/**
 * @file src/lib/oa/briefs/fx-proxy.ts
 * @desc Take-home brief: a backend exchange-rate proxy that must serve far more
 *       requests than its upstream quota allows.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { define } from "../pools";

export const fxProxy = define({
  id: "rate-proxy-quota",
  title: "Exchange rate proxy under an upstream quota",
  track: "backend",
  level: "mid",
  timeLimit: 300,
  timeLabel: "about 5 hours (no stated limit)",
  summary:
    "Extend a scaffolded service so it returns fresh exchange rates from a third-party provider that allows far fewer calls per day than your service must answer.",
  stack: [
    "A scaffold in a typed functional style is provided",
    "The upstream rate service runs locally in a container",
    "Extra dependencies are allowed",
  ],
  sections: [
    {
      heading: "Goal",
      body: 'Your service answers "what is the rate from currency A to currency B" for a fixed set of supported currencies, by calling a third-party rate service.',
    },
    {
      heading: "Requirements",
      items: [
        "Return a rate for any pair of supported currencies.",
        "A returned rate is never older than 5 minutes.",
        "The service must handle at least 10,000 successful requests a day using one upstream token.",
        "The upstream allows 1,000 calls a day per token.",
        "Write the live client for the upstream service.",
        "Consumers get descriptive errors.",
        "Fix any unsafe code you find in the scaffold.",
      ],
    },
  ],
  deliverables: ["Link to a branch on a public code host", "README"],
  criteria: [
    "Finding your way in an existing codebase",
    "Keeping it simple",
    "Production-style code",
    "How you deal with the third party's limits",
    "You walk through the code in a follow-up interview",
  ],
  aiPolicy:
    "Not stated. The follow-up interview is a code walkthrough, so anything you submit you must be able to explain.",
  sourcePattern:
    'A backend take-home of the "third-party quota puzzle" kind: freshness and volume requirements that cannot both be met by naive pass-through. Rewritten as a pattern.',
  scopeNote:
    '"Keeping it simple" is a stated criterion. The numbers in the brief are the puzzle: work them out on paper before you write code.',
  ambiguities: [
    {
      id: "batch",
      question:
        "Can the upstream return several pairs in one call, and does one call count once against the quota however many pairs it carries?",
      why: "It decides whether a full refresh every few minutes fits in 1,000 calls. Read the upstream's documentation or code. Do not assume.",
      strong:
        "Checks the upstream's actual interface, writes the arithmetic in the README (refreshes per day times calls per refresh against the quota), and designs from that.",
    },
    {
      id: "stale",
      question:
        "When the upstream is down and the cached rate passes 5 minutes, do you serve the stale rate or an error?",
      why: "The freshness rule is written as a hard requirement. Serving stale data silently breaks it.",
      strong:
        "Returns a clear error once data is older than the limit, and says in the README that a product owner might prefer stale-with-a-flag.",
    },
    {
      id: "age",
      question:
        'Is "5 minutes old" measured from when you fetched the rate or from a timestamp the upstream attaches?',
      why: "If the upstream's own timestamp lags, a just-fetched rate may already be minutes old.",
      strong: "Looks at the upstream response for a timestamp, picks one definition and states it.",
    },
    {
      id: "cold",
      question: "What happens to requests that arrive before the first refresh has completed?",
      why: "A cold start with an empty cache is the first thing a reviewer hits.",
      strong:
        'Fetches on startup before accepting traffic, or returns a defined "not ready" error. Never a crash or a hang.',
    },
    {
      id: "same",
      question:
        "What is returned for the same currency on both sides, or for an unsupported currency?",
      why: "Both are easy inputs for a reviewer to try.",
      strong:
        "Defines both: a validation error for unsupported codes, and either 1 or a validation error for same-currency, stated.",
    },
    {
      id: "successful",
      question: "Do the 10,000 daily requests spread evenly, or can they arrive in bursts?",
      why: "A per-request upstream call on cache miss fails under a burst even if the daily average fits.",
      strong: "Makes the number of upstream calls independent of incoming traffic.",
    },
  ],
  scope: [
    {
      id: "read",
      feature: "Read the scaffold and the upstream's interface, do the quota arithmetic",
      hours: 0.75,
      tier: "must",
      why: "Everything depends on what one upstream call can return.",
    },
    {
      id: "client",
      feature: "Live upstream client with timeouts and error mapping",
      hours: 1,
      tier: "must",
      why: "Asked for directly.",
    },
    {
      id: "cache",
      feature: "Cache with age tracking and a refresh strategy that fits the quota",
      hours: 1,
      tier: "must",
      why: "The core of the puzzle.",
    },
    {
      id: "errors",
      feature: "Descriptive consumer errors: unsupported pair, stale data, upstream failure",
      hours: 0.5,
      tier: "must",
      why: "Asked for directly.",
    },
    {
      id: "unsafe",
      feature: "Find and fix the unsafe code in the scaffold",
      hours: 0.4,
      tier: "must",
      why: "Asked for directly, and easy to forget.",
    },
    {
      id: "tests",
      feature: "Tests for freshness, quota use and error paths, with a fake clock",
      hours: 0.75,
      tier: "must",
      why: "Production-style code is a criterion, and time-based logic is where bugs hide.",
    },
    {
      id: "readme",
      feature: "README with the arithmetic and the trade-offs",
      hours: 0.3,
      tier: "must",
      why: "The reasoning is what the interview will start from.",
    },
    {
      id: "single-flight",
      feature: "Guarantee one upstream call when many requests hit an expired cache together",
      hours: 0.5,
      tier: "should",
      why: "A real production concern here. Skippable only if refresh is purely scheduled.",
    },
    {
      id: "metrics",
      feature: "Metrics, tracing, dashboards",
      hours: 1,
      tier: "cut",
      why: "Mention them. Simplicity is a criterion.",
    },
    {
      id: "distributed",
      feature: "Shared cache for several instances",
      hours: 1.5,
      tier: "cut",
      why: "One instance meets the stated numbers. Note what changes with more.",
    },
    {
      id: "multi-token",
      feature: "Token rotation to raise the quota",
      hours: 0.75,
      tier: "cut",
      why: "The brief says one token.",
    },
  ],
  decisions: [
    {
      id: "refresh",
      question: "When do you call the upstream?",
      options: [
        {
          id: "scheduled-all",
          label: "On a timer: fetch all supported pairs in one batch and keep them in memory",
          when: "The upstream accepts many pairs per call. Upstream usage is then fixed and independent of traffic.",
          cost: "You fetch pairs nobody asks for. Needs a background task and a startup fetch.",
          signals:
            "You did the arithmetic. A refresh every few minutes is a few hundred calls a day, well under the quota.",
          edge: "Pick an interval shorter than 5 minutes, or a rate fetched 4:59 ago goes stale before the next refresh lands.",
        },
        {
          id: "lazy-all",
          label:
            "On demand: when the cache is older than the limit, the next request triggers one batch refresh",
          when: "You want no background work and no calls during idle periods.",
          cost: "The triggering request waits for the upstream. Concurrent requests need to share one refresh.",
          signals: "Good if you handle the concurrent-refresh case explicitly.",
          edge: "Without single-flight, a burst at expiry sends many upstream calls at once.",
        },
        {
          id: "lazy-pair",
          label: "On demand per pair: fetch a pair when it is missing or old",
          when: "Only if the upstream cannot batch, and then the numbers need rechecking.",
          cost: "Upstream calls grow with the number of distinct pairs requested. With a few currencies there are dozens of ordered pairs, each refreshed up to 288 times a day.",
          signals: "Usually means the arithmetic was not done.",
          edge: "Work out pairs times refreshes per day and compare with 1,000.",
        },
      ],
      followUp:
        "Show the numbers: how many upstream calls does your design make in 24 hours at zero traffic, and at 10,000 requests?",
    },
    {
      id: "stale-policy",
      question: "The upstream fails and your newest rate is 6 minutes old. What do you return?",
      options: [
        {
          id: "error",
          label: "An error that says rates are temporarily unavailable",
          when: "The brief states the 5-minute rule without exceptions.",
          cost: "Availability drops whenever the upstream does.",
          signals: "You treat a written requirement as binding and make the failure visible.",
          edge: "Retry the upstream with backoff in the background so recovery is quick, and count those retries against the quota.",
        },
        {
          id: "stale-flag",
          label: "The stale rate, marked with its age",
          when: "Only if you can defend that consumers prefer old data to none, and say it breaks the letter of the brief.",
          cost: "Violates a stated requirement unless the reviewer agrees.",
          signals: "Product thinking, but risky as a default.",
          edge: "For money, an old rate can be worse than none.",
        },
        {
          id: "stale-silent",
          label: "The stale rate with no marker",
          when: "Never.",
          cost: "Consumers cannot tell good data from bad.",
          signals: "The requirement was missed.",
          edge: "This is what happens by accident when the cache has no age check.",
        },
      ],
      followUp: "How does your code know a cached rate's age, and which clock does the test use?",
    },
    {
      id: "derive",
      question: "How do you cover every pair of supported currencies?",
      options: [
        {
          id: "all-pairs",
          label: "Request every ordered pair from the upstream in the batch",
          when: "The upstream handles the full list in one call.",
          cost: "A larger request and response.",
          signals: "Simple and exact: you return what the provider quotes.",
          edge: "Check any limit on pairs per call in the upstream.",
        },
        {
          id: "via-base",
          label: "Fetch rates against one base currency and compute cross rates",
          when: "The upstream cannot batch enough pairs.",
          cost: "Computed cross rates differ slightly from quoted ones, and rounding needs care.",
          signals: "Resourceful, if you state that the rates are derived.",
          edge: "Use decimal arithmetic. Binary floats accumulate error in division and multiplication.",
        },
      ],
      followUp: "Which numeric type holds a rate in your code, and what happens on division?",
    },
    {
      id: "scaffold",
      question: "How far do you depart from the scaffold's style?",
      options: [
        {
          id: "follow",
          label: "Follow its patterns and layering, even where you would choose otherwise",
          when: "The first stated criterion is working in an existing codebase.",
          cost: "Slower if the style is new to you.",
          signals: "You can join a team's code without rewriting it.",
          edge: "Following the style does not mean keeping its unsafe parts. The brief asks you to fix those.",
        },
        {
          id: "restructure",
          label: "Restructure to the style you know best",
          when: "Rarely. Perhaps for one module that is clearly broken.",
          cost: "The diff grows and the reviewer cannot see how you work with existing code.",
          signals: "Reads as ignoring the criterion.",
          edge: "If you change a pattern, say why in the README in one line.",
        },
      ],
      followUp:
        "What was the unsafe code in the scaffold, how did you spot it, and what did you replace it with?",
    },
  ],
  traps: [
    {
      id: "no-arithmetic",
      text: "No quota arithmetic anywhere: the design is not shown to fit 1,000 calls a day.",
      fix: "Put the calculation in the README, and write a test that counts upstream calls over a simulated day.",
    },
    {
      id: "per-request",
      text: "Upstream calls scale with incoming requests or with distinct pairs.",
      fix: "Make upstream usage a function of time only.",
    },
    {
      id: "stampede",
      text: "Many concurrent requests at cache expiry each call the upstream.",
      fix: "Share one in-flight refresh, or refresh only on a schedule.",
    },
    {
      id: "cold-start",
      text: "The first requests after start crash, hang or return an empty result.",
      fix: "Fetch before serving, or return a defined not-ready error.",
    },
    {
      id: "unsafe-left",
      text: "The unsafe code in the scaffold is still there.",
      fix: "Search the scaffold for unchecked access, ignored errors and unbounded waits, and note what you changed.",
    },
    {
      id: "real-clock-tests",
      text: "Tests sleep or depend on wall time.",
      fix: "Inject a clock so freshness tests run instantly and deterministically.",
    },
    {
      id: "interval-equals-limit",
      text: "The refresh interval equals the freshness limit, so rates are stale between refreshes.",
      fix: "Refresh comfortably inside the limit, allowing for upstream latency and one failed attempt.",
    },
  ],
  poolTraps: ["committed-key", "no-run-steps", "overbuilt"],
  rubric: [
    {
      id: "f-fresh",
      group: "correctness",
      text: "No code path can return a rate older than the stated limit, and a test proves it.",
      weight: 9,
    },
    {
      id: "f-quota",
      group: "correctness",
      text: "Upstream calls per day are bounded below the quota whatever the traffic, and the README shows the numbers.",
      weight: 9,
    },
    {
      id: "f-errors",
      group: "error and loading states",
      text: "Unsupported currency, upstream failure and not-ready each produce a distinct, descriptive error.",
      weight: 6,
    },
  ],
  explain: [
    {
      id: "f-math",
      question: "Why does your design fit inside the upstream quota?",
      covers:
        "Refresh interval, refreshes per day, calls per refresh, the margin left for retries, and why traffic does not change the result.",
    },
    {
      id: "f-concurrent",
      question:
        "Two hundred requests arrive in the same second just after the cache expired. What happens?",
      covers:
        "Whether a refresh is already scheduled or triggered, how the requests share it or wait, and how many upstream calls result.",
    },
    {
      id: "f-timeout",
      question: "The upstream takes 30 seconds to answer. What do callers of your service see?",
      covers:
        "The client timeout, what the cache serves meanwhile if still fresh, and the error once it is not.",
    },
  ],
});
