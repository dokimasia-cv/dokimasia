/**
 * @file src/lib/oa/briefs/order-api.ts
 * @desc Take-home brief: a delivery order REST API with an exact contract, graded by an
 *       automated test suite.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { define } from "../pools";

export const orderApi = define({
  id: "order-api-contract",
  title: "Delivery order API graded by automated tests",
  track: "backend",
  level: "mid",
  timeLimit: 360,
  timeLabel: "about 6 hours (no stated limit)",
  summary:
    "Three REST endpoints for delivery orders with an exact contract: an automated suite checks paths, methods, bodies and status codes, and taking an order must be safe under concurrent requests.",
  stack: [
    "One of a short list of backend languages",
    "Runs under Docker Compose with a start script at the repo root",
    "A SQL database",
    "Route distance from a maps provider's API, key supplied by configuration",
  ],
  sections: [
    {
      heading: "Goal",
      body: "Build a small order service. Reviewers run it with one script and point an automated test suite at it. Human review comes only after the suite passes.",
    },
    {
      heading: "Endpoints",
      items: [
        "Place an order: the body has an origin and a destination, each an array of exactly two strings (latitude, longitude). The response has a unique id, the route distance in whole metres from the maps API, and a status of unassigned.",
        "Take an order: a request on one order id that sets it to taken. An order can be taken once. A second attempt gets an error.",
        "List orders: paginated by page and limit query parameters, both validated.",
        "Every failure returns a JSON body with an error message and a fitting HTTP status.",
      ],
    },
    {
      heading: "Operational rules",
      items: [
        "A start script at the repository root brings up everything, including the database schema, with no manual steps.",
        "The service listens on a fixed port stated in the brief.",
        "Unit tests are required. Integration tests are a strong bonus.",
        "The repository name must not include the company's name or words that make the exercise easy to search for.",
      ],
    },
  ],
  deliverables: [
    "Git repository",
    "Compose file and start script at the root",
    "README that explains how to set the maps API key",
  ],
  criteria: [
    "Exact adherence to the API contract, checked by automated tests",
    "A clean, simple, working solution",
    "Production readiness",
    "Tests",
  ],
  aiPolicy: "Not stated. Ask or disclose.",
  sourcePattern:
    'A backend take-home of the "exact output contract" kind, where an automated suite gates human review. Rewritten as a pattern: check every field name and status code against the brief you actually receive.',
  scopeNote:
    "With automated grading, a field name off by one letter scores the same as no submission. Contract first, polish second.",
  ambiguities: [
    {
      id: "coord-validation",
      question:
        "What counts as invalid coordinates: numbers instead of strings, three elements, out-of-range values, non-numeric strings?",
      why: "The suite will send bad input. Each case needs the same kind of error response.",
      strong:
        "Rejects everything that is not exactly two numeric strings within latitude and longitude ranges, and tests each case.",
    },
    {
      id: "status-codes",
      question:
        "Which status code does each failure use: taking a taken order, an unknown id, a malformed body?",
      why: "Automated tests compare codes exactly. If the brief leaves one open, your choice may still be tested.",
      strong:
        "Uses what the brief states verbatim. For anything unstated, picks the conventional code, lists the choices in the README, and asks if there is a contact.",
    },
    {
      id: "no-route",
      question: "What should happen when the maps API fails or finds no route?",
      why: "The order cannot have a distance. Creating it anyway or crashing are both wrong.",
      strong:
        "Returns a JSON error with a fitting status, creates nothing, and puts a timeout on the call.",
    },
    {
      id: "pagination",
      question: "Is page numbering 0-based or 1-based, and what is returned beyond the last page?",
      why: "Off-by-one here fails list tests.",
      strong:
        "Follows the brief's wording exactly. Returns an empty array past the end unless told otherwise. Rejects zero, negative and non-integer values.",
    },
    {
      id: "distance-kind",
      question: "Is distance the driving route or the straight line, and in which unit and type?",
      why: "The brief says the maps API and whole metres. A float or a kilometre value fails a type check.",
      strong:
        "Uses the provider's route distance in metres as an integer, and verifies the response field in the provider's documentation.",
    },
    {
      id: "key",
      question: "How does the reviewer supply the maps API key?",
      why: "If the start script needs an edit inside a source file, the automated run fails.",
      strong:
        "One documented environment variable or env file, read by Compose, with a clear startup error when missing.",
    },
  ],
  scope: [
    {
      id: "contract",
      feature: "Three endpoints matching the contract exactly, with contract tests",
      hours: 1.5,
      tier: "must",
      why: "The gate.",
    },
    {
      id: "validation",
      feature: "Input validation and uniform JSON errors",
      hours: 0.75,
      tier: "must",
      why: "Explicitly required for every failure case.",
    },
    {
      id: "take-atomic",
      feature: "Atomic take-order under concurrency, with a test that races it",
      hours: 0.75,
      tier: "must",
      why: "The one real engineering problem in the brief.",
    },
    {
      id: "maps",
      feature: "Maps client behind an interface, with timeout and error handling",
      hours: 0.75,
      tier: "must",
      why: "Required, and it must be replaceable in tests.",
    },
    {
      id: "run",
      feature: "Compose file, start script, schema migration, wait for the database",
      hours: 0.75,
      tier: "must",
      why: "If the script fails, nothing is graded.",
    },
    {
      id: "unit",
      feature: "Unit tests for validation and order logic",
      hours: 0.75,
      tier: "must",
      why: "Stated as required.",
    },
    {
      id: "readme",
      feature: "README: key setup, run steps, decisions",
      hours: 0.3,
      tier: "must",
      why: "A deliverable.",
    },
    {
      id: "integration",
      feature: "Integration tests against a real database in Compose",
      hours: 1,
      tier: "should",
      why: "Called a strong bonus, and it is how you check the contract yourself.",
    },
    {
      id: "cache-distance",
      feature: "Caching of distance lookups",
      hours: 0.5,
      tier: "cut",
      why: "Not asked. Adds state to get wrong.",
    },
    {
      id: "auth",
      feature: "Authentication, rate limiting, API docs UI",
      hours: 1.5,
      tier: "cut",
      why: "Not in the contract, and extra middleware can change responses the suite expects.",
    },
  ],
  decisions: [
    {
      id: "take-race",
      question: "How do you make sure an order is taken only once?",
      options: [
        {
          id: "conditional-update",
          label: "One UPDATE with the current status in the WHERE clause, then check rows affected",
          when: "Any SQL database. The simplest correct answer.",
          cost: 'You must tell "already taken" from "no such order", which needs a second read or a smarter query.',
          signals: "You let the database do the atomic step.",
          edge: "Zero rows affected has two meanings. Return the right error for each.",
        },
        {
          id: "row-lock",
          label: "Transaction with a locking read (SELECT ... FOR UPDATE), check, then update",
          when: "You need to read and decide on more than the status.",
          cost: "More statements, and lock handling to explain.",
          signals: "Also correct. Be ready to say what isolation level you rely on.",
          edge: "Forgetting the locking clause turns this into the broken read-then-write version.",
        },
        {
          id: "read-then-write",
          label: "Read the order, check status in code, then write",
          when: "Never under concurrency.",
          cost: "Two requests can both read unassigned and both succeed.",
          signals: "The bug the brief warns about.",
          edge: "It passes every sequential test.",
        },
      ],
      followUp:
        "Describe the test that proves two simultaneous take requests give one success and one error.",
    },
    {
      id: "maps-seam",
      question: "How does the maps API fit into your code and tests?",
      options: [
        {
          id: "interface-fake",
          label: "A small distance interface, a real client for production, a fake in unit tests",
          when: "Always a good default.",
          cost: "A few lines of indirection.",
          signals: "Tests run offline and you can simulate failures and no-route.",
          edge: "Still run the real client once by hand. A fake cannot tell you the response field moved.",
        },
        {
          id: "http-mock",
          label: "Call the client directly and stub HTTP in tests",
          when: "You want tests to cover the request and response parsing.",
          cost: "Stubs tied to the provider's response shape.",
          signals: "Good coverage of the parsing code.",
          edge: "Recorded responses can contain your API key. Scrub them.",
        },
        {
          id: "live-in-tests",
          label: "Tests call the live API",
          when: "At most one opt-in smoke test.",
          cost: "Slow, flaky, costs quota, and fails for a reviewer with no key.",
          signals: "Tests that need a paid key do not count as passing tests.",
          edge: "CI without the key must still be green.",
        },
      ],
      followUp:
        "The maps API returns success but with no route between the points. What does your service respond, and is anything stored?",
    },
    {
      id: "startup",
      question: "How does the start script get a working system from nothing?",
      options: [
        {
          id: "healthcheck-migrate",
          label:
            "Compose health check on the database, app waits for it, migrations run at app start or as a one-off service",
          when: "The standard approach.",
          cost: "A little Compose knowledge.",
          signals: "You know containers start in parallel and readiness differs from started.",
          edge: "Run the script twice. Migrations must be safe to repeat.",
        },
        {
          id: "sleep",
          label: "A fixed sleep before migrating",
          when: "Not on a reviewer's machine of unknown speed.",
          cost: "Too short fails, too long wastes time.",
          signals: "Fragile.",
          edge: "A cold image pull changes timing completely.",
        },
        {
          id: "retry-loop",
          label: "App retries the database connection with backoff",
          when: "A fine alternative or addition to health checks.",
          cost: "A few lines of retry code.",
          signals: "The service tolerates start order, which also helps in production.",
          edge: "Cap the retries and exit with a clear message.",
        },
      ],
      followUp:
        "You delete all containers and volumes and run the script. List what happens in order until the first request succeeds.",
    },
    {
      id: "contract-check",
      question: "How do you verify the contract before the automated suite does?",
      options: [
        {
          id: "own-contract-tests",
          label: "Write your own black-box tests from the brief, field by field",
          when: "Always, when grading is automated.",
          cost: "An hour that produces no features.",
          signals: "You treat the spec as the product.",
          edge: "Write them from the brief's text, not from your implementation, or they share its mistakes.",
        },
        {
          id: "manual",
          label: "Check by hand with a few requests",
          when: "Only as a supplement.",
          cost: "Easy to miss an error case or a type.",
          signals: "Thin evidence.",
          edge: "A number where a string is expected looks the same in most tools.",
        },
      ],
      followUp:
        "Which error case in the brief was easiest to get wrong, and how does your test pin it?",
    },
  ],
  traps: [
    {
      id: "contract-drift",
      text: "A field name, type or status code differs slightly from the brief.",
      fix: "Copy names from the brief. Add black-box tests that assert exact bodies and codes.",
    },
    {
      id: "coords-as-numbers",
      text: "Coordinates sent as numbers are accepted, though the contract says strings.",
      fix: "Validate type and count before parsing values.",
    },
    {
      id: "take-race",
      text: "Two concurrent take requests both succeed.",
      fix: "Atomic conditional update or locking read, plus a concurrent test.",
    },
    {
      id: "start-fails",
      text: "The start script fails on a clean machine: database not ready, missing key, port clash.",
      fix: "Run it from a fresh clone with no containers or volumes.",
    },
    {
      id: "html-errors",
      text: "Some failures return the framework's default HTML or text error instead of JSON.",
      fix: "Add a catch-all error handler and test an unknown route and a malformed body.",
    },
    {
      id: "repo-name",
      text: "The repository name breaks the naming rule in the brief.",
      fix: "Read the submission rules again before you create the repo.",
    },
    {
      id: "float-distance",
      text: "Distance is returned as a float or in the wrong unit.",
      fix: "Store and return an integer number of metres.",
    },
  ],
  poolTraps: ["committed-key", "missing-deliverable", "works-on-my-machine", "one-commit"],
  rubric: [
    {
      id: "o-contract",
      group: "correctness",
      text: "Every path, method, field name, type and status code matches the brief, and your own black-box tests assert them.",
      weight: 10,
    },
    {
      id: "o-once",
      group: "correctness",
      text: "A concurrent test shows an order can be taken exactly once.",
      weight: 8,
    },
    {
      id: "o-script",
      group: "deliverables",
      text: "The start script brings up a working system from a clean clone with only the API key supplied.",
      weight: 9,
    },
    {
      id: "o-json-errors",
      group: "error and loading states",
      text: "Every failure, including unknown routes and malformed JSON, returns the JSON error shape.",
      weight: 6,
    },
  ],
  explain: [
    {
      id: "o-race",
      question: "Why can two couriers not take the same order in your service?",
      covers:
        "The single statement or lock that makes it atomic, what the losing request sees, and how you tested it.",
    },
    {
      id: "o-validate",
      question:
        "Where is the request body validated, and what are all the ways an order request can be rejected?",
      covers:
        "The validation layer, each rule (count, type, numeric, range), and the one error shape they share.",
    },
    {
      id: "o-boot",
      question:
        "What does the start script do, and what if the database takes a minute to come up?",
      covers: "Compose services, readiness, migrations, idempotency on re-run.",
    },
  ],
});
