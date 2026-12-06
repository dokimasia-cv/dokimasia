/**
 * @file src/lib/oa/briefs/polled-search.ts
 * @desc Take-home brief: a frontend departures list filled in by polling an
 *       asynchronous search API.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { define } from "../pools";

export const polledSearch = define({
  id: "polled-departures",
  title: "Departure results from a polled search API",
  track: "frontend",
  level: "junior",
  timeLimit: 300,
  timeLabel: "about 5 hours (no stated limit)",
  summary:
    "A small deployed site: an onboarding screen starts a search for bus departures on a fixed route and date, and a results list fills in as an asynchronous search API is polled to completion.",
  stack: [
    "Free choice of stack (the team leans to Node and React)",
    "CSS preprocessor allowed",
    "Must be deployed publicly",
  ],
  sections: [
    {
      heading: "Goal",
      body: "Show one-way departures for a fixed origin, destination and date, for one adult, using the company's search API. A first screen invites the user to start the search. A second lists the results.",
    },
    {
      heading: "Requirements",
      items: [
        "An onboarding screen with a control that starts the search.",
        "A list of departures. Each shows departure time, arrival time, location name and total price.",
        "Requests carry the headers the API requires, including an access token given with the brief.",
        "The search is asynchronous: the first response may be incomplete, and you poll until the API reports the search is complete.",
        "The site is deployed.",
        "Bonus: localisation and responsive layout.",
      ],
    },
    {
      heading: "Note",
      body: "The API's own documentation describes the response shape and the polling parameters. Read it before writing code: the details are not repeated here and you should not trust a summary over the documentation.",
    },
  ],
  deliverables: ["Pull request from a fork of the starter repository", "URL of the deployed site"],
  criteria: [
    "Code quality, maintainability and readability",
    "Attention to user experience",
    "Unlisted features and amount of code are explicitly not rewarded",
  ],
  aiPolicy: "Not stated. Ask or disclose.",
  sourcePattern:
    'A frontend take-home of the "polled search" kind, common at travel companies: start a search, poll, merge partial results. Rewritten as a pattern.',
  scopeNote:
    "The brief says extra features and code volume earn nothing, and that user experience counts. Depth belongs in the polling behaviour and the states of the list.",
  ambiguities: [
    {
      id: "merge",
      question: "Does each poll return the full result so far, or only new items since some index?",
      why: "It decides whether you replace or append. Getting it wrong shows duplicates or loses earlier results.",
      strong:
        "Reads the API documentation for the polling parameters, logs two real responses, and writes the merge to match what they saw.",
    },
    {
      id: "token",
      question: "The access token is needed for every call. May it ship in browser code?",
      why: "A token in a deployed frontend is public. A thin server proxy hides it but adds a backend.",
      strong:
        "Proxies through a small server or serverless function with the token in an env variable. If they stay frontend-only, they say plainly that the token is exposed.",
    },
    {
      id: "refs",
      question: "How are location and operator names attached to a departure?",
      why: "Results in this kind of API often reference related records by id in sibling arrays. Verify in the real response.",
      strong:
        "Builds lookup maps once per response and joins in a mapping function, with a fallback for a missing reference.",
    },
    {
      id: "money-time",
      question: "In what unit is the price, and in which time zone are the times?",
      why: "Minor units shown as major units are off by a factor of 100. Times converted to the viewer's zone are wrong for a traveller.",
      strong:
        "Checks the response for unit, currency and zone fields, formats with Intl, and shows times in the local time of the departure and arrival places.",
    },
    {
      id: "stop",
      question: "How often should you poll, and when do you give up?",
      why: "Polling forever on a search that never completes hammers a production API.",
      strong:
        "Uses the interval the documentation suggests, stops on completion, on unmount, and after a maximum number of attempts with a retry option.",
    },
    {
      id: "date",
      question:
        "The fixed date in the brief may already be in the past when the reviewer opens the site. What then?",
      why: "A search for a past date may return nothing, and the site looks broken.",
      strong:
        "Keeps the date in configuration, handles the empty result as a state, and mentions it in the README.",
    },
    {
      id: "sort",
      question: "In what order are departures listed?",
      why: "Partial results arriving out of order make the list jump.",
      strong: "Sorts by departure time after each merge so new items slot in.",
    },
  ],
  scope: [
    {
      id: "api",
      feature: "API module: start search, poll, merge, typed mapping to a view model",
      hours: 1.25,
      tier: "must",
      why: "The core. Keep it free of UI code so it can be tested.",
    },
    {
      id: "onboarding",
      feature: "Onboarding screen that starts the search",
      hours: 0.4,
      tier: "must",
      why: "Required.",
    },
    {
      id: "list",
      feature: "Results list with the four fields, formatted",
      hours: 0.75,
      tier: "must",
      why: "Required.",
    },
    {
      id: "states",
      feature: "States: searching with partial results, complete, empty, error with retry",
      hours: 0.75,
      tier: "must",
      why: "User experience is a stated criterion, and a gradually filling list is the interesting part.",
    },
    {
      id: "proxy",
      feature: "Token kept server-side behind a thin proxy",
      hours: 0.6,
      tier: "must",
      why: "The site is deployed publicly with a token that is not yours.",
    },
    { id: "deploy", feature: "Deploy and README", hours: 0.5, tier: "must", why: "A deliverable." },
    {
      id: "tests",
      feature: "Tests for merge and mapping with recorded responses",
      hours: 0.6,
      tier: "must",
      why: "Maintainability is judged, and merge logic is easy to break.",
    },
    {
      id: "responsive",
      feature: "Bonus: responsive layout",
      hours: 0.5,
      tier: "should",
      why: "A named bonus and cheap with a simple list.",
    },
    {
      id: "i18n",
      feature: "Bonus: localisation",
      hours: 1,
      tier: "should",
      why: "A named bonus. Do it only when everything above is solid.",
    },
    {
      id: "filters",
      feature: "Filters, sorting controls, date picker, return trips",
      hours: 1.5,
      tier: "cut",
      why: "The brief fixes the route and date and says unlisted features are not rewarded.",
    },
    {
      id: "animation",
      feature: "Elaborate animation and branding",
      hours: 1,
      tier: "cut",
      why: 'Looks are not what "user experience" means here. States are.',
    },
  ],
  decisions: [
    {
      id: "poll-loop",
      question: "How do you structure the polling?",
      options: [
        {
          id: "async-loop",
          label:
            "One async function that loops: request, merge, wait, repeat until complete or cancelled",
          when: "You want the whole protocol readable in one place.",
          cost: "Cancellation must be threaded through with an AbortSignal or a flag.",
          signals: "Clear control flow that is easy to test with a fake API.",
          edge: "Wait after a response arrives, not on a fixed clock, so slow responses do not stack up.",
        },
        {
          id: "interval",
          label: "setInterval that fires a request every N seconds",
          when: "Rarely the best choice.",
          cost: "Requests can overlap when a response is slower than the interval, and results arrive out of order.",
          signals: "Reviewers look for the overlap problem.",
          edge: "Clearing the interval does not cancel a request already in flight.",
        },
        {
          id: "library",
          label: "A query library's refetch interval",
          when: "You know the library well, including how it merges pages.",
          cost: "Incremental merge and stop conditions must fit the library's model.",
          signals: "Fine if you can explain how partial results accumulate.",
          edge: "A default that replaces data on each refetch drops earlier partial results if the API sends only new ones.",
        },
      ],
      followUp:
        "The user leaves the results screen mid-search. Which line of your code stops the polling, and what happens to a request already in flight?",
    },
    {
      id: "token-place",
      question: "Where does the API token live?",
      options: [
        {
          id: "proxy",
          label: "On a thin server or serverless proxy, in an env variable",
          when: "The site is public and the token belongs to someone else.",
          cost: "A backend piece to write and deploy.",
          signals: "You know a deployed frontend cannot keep a secret.",
          edge: "Forward only the search paths. A general-purpose proxy is a new hole.",
        },
        {
          id: "client-env",
          label: "In a frontend env variable",
          when: "Only if the brief says the token is public, and you note it.",
          cost: "Anyone can copy it from the network tab.",
          signals: "Acceptable with an explicit note. Without one it reads as not knowing.",
          edge: "Build-time env variables are inlined into the bundle.",
        },
        {
          id: "committed",
          label: "In the source",
          when: "Never.",
          cost: "It is in the fork's history for good.",
          signals: "A fail on basic practice.",
          edge: "The pull request makes it visible to everyone watching the upstream repository.",
        },
      ],
      followUp:
        "How would you show a teammate that the token is, or is not, visible to a visitor of your deployed site?",
    },
    {
      id: "partial-ux",
      question: "What does the user see while results are still arriving?",
      options: [
        {
          id: "progressive",
          label: 'Show departures as they arrive, with a visible "still searching" indicator',
          when: "Partial results are useful on their own.",
          cost: "The list changes under the user. Sorting and stable keys matter.",
          signals: "You thought about a search that takes many seconds.",
          edge: "Announce completion to screen readers once, not on every poll.",
        },
        {
          id: "wait-all",
          label: "Show a loader until the search is complete, then the whole list",
          when: "Searches finish quickly, or partial lists would mislead.",
          cost: "A long blank wait on a slow search.",
          signals: "Simple and defensible if you say why.",
          edge: "Needs a timeout so the loader cannot spin forever.",
        },
      ],
      followUp:
        "A new, earlier departure arrives while the user is reading the fifth row. What happens to their scroll position?",
    },
    {
      id: "view-model",
      question: "Where do you turn API records into what a row displays?",
      options: [
        {
          id: "mapper",
          label: "A pure mapping function: raw response in, list of row models out",
          when: "Always a good fit when records reference each other by id.",
          cost: "One more type and function.",
          signals: "Components stay dumb, and the join is unit tested with a recorded response.",
          edge: "Decide what a row shows when a referenced location is missing.",
        },
        {
          id: "in-component",
          label: "Look up names and format values inside the row component",
          when: "Tiny prototypes.",
          cost: "Each row searches arrays on every render, and nothing is testable without rendering.",
          signals: "Weak on the maintainability criterion.",
          edge: "Lookups by array search get slow as results grow.",
        },
      ],
      followUp: "Show how a price reaches the screen, from the raw field to the formatted text.",
    },
  ],
  traps: [
    {
      id: "replace-not-merge",
      text: "Each poll replaces the list, or appends blindly and duplicates rows.",
      fix: "Check what the API returns per poll and merge by id.",
    },
    {
      id: "poll-forever",
      text: "Polling never stops: no completion check, no attempt limit, no cleanup on unmount.",
      fix: "Three stop conditions: complete, cancelled, too many attempts.",
    },
    {
      id: "price-units",
      text: "Price shown in the wrong unit or without currency.",
      fix: "Verify the unit in the response and format with Intl.NumberFormat.",
    },
    {
      id: "viewer-timezone",
      text: "Times are converted to the viewer's time zone.",
      fix: "Show local time at the departure and arrival places, using the zone the API gives.",
    },
    {
      id: "token-shipped",
      text: "The provided API token is in the client bundle or the repository.",
      fix: "Proxy it. Check the deployed bundle and the network tab.",
    },
    {
      id: "past-date",
      text: "The hardcoded date is in the past at review time and the list is empty with no explanation.",
      fix: "Make the date configurable and give the empty state a message.",
    },
    {
      id: "extras",
      text: "Time went to unlisted features while the states of the list are thin.",
      fix: "The brief says extras are not rewarded. Believe it.",
    },
  ],
  poolTraps: ["no-states", "committed-key", "missing-deliverable", "no-run-steps"],
  rubric: [
    {
      id: "p-complete",
      group: "correctness",
      text: "The list ends up with every departure exactly once, however many polls it took.",
      weight: 9,
    },
    {
      id: "p-stop",
      group: "correctness",
      text: "Polling stops on completion, on leaving the screen, and after a maximum number of attempts.",
      weight: 7,
    },
    {
      id: "p-partial",
      group: "error and loading states",
      text: "The user can tell searching, complete, empty and failed apart at a glance.",
      weight: 7,
    },
    {
      id: "p-token",
      group: "security",
      text: "The provided token cannot be read from the deployed site.",
      weight: 7,
    },
  ],
  explain: [
    {
      id: "p-protocol",
      question: "Describe the search protocol as your code implements it, request by request.",
      covers:
        "Start, the completion flag, the polling parameter, the wait between polls, the merge, and each stop condition.",
    },
    {
      id: "p-join",
      question: "How does a row get its location name?",
      covers: "The reference by id, the lookup map, where the join happens and the fallback.",
    },
    {
      id: "p-slow",
      question:
        "The API takes 40 seconds to complete a search. Talk me through what the user sees over time.",
      covers:
        "First paint, partial rows, the indicator, completion, and what happens on an error midway.",
    },
  ],
});
