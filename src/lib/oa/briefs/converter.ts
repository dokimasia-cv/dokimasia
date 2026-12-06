/**
 * @file src/lib/oa/briefs/converter.ts
 * @desc Take-home brief: a frontend currency converter built on a third-party exchange-
 *       rate API.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { define } from "../pools";

export const converter = define({
  id: "currency-converter",
  title: "Currency converter",
  track: "frontend",
  level: "junior",
  timeLimit: 120,
  timeLabel: "2 hours",
  summary:
    "A small conversion tool like the one a search engine shows: pick two currencies, type an amount, see the converted value from a third-party API.",
  stack: [
    "Any frontend framework",
    "A public exchange-rate API with a currencies endpoint and a convert endpoint, on a free plan that needs a registered API key. CurrencyBeacon (/v1/currencies and /v1/convert) fits; any API of that shape works",
  ],
  sections: [
    {
      heading: "Goal",
      body: "A simple currency conversion tool, similar to the widget a search engine shows when you search for a conversion.",
    },
    {
      heading: "Requirements",
      items: [
        'Two select boxes, "from" and "to", filled from the API\'s currencies endpoint.',
        'An amount input for the "from" currency.',
        'The converted value comes from the API\'s convert endpoint and is shown for the "to" currency.',
      ],
    },
    {
      heading: "Hint from the brief",
      body: "Look closely at what the API returns and choose the most suitable fields to map into your UI.",
    },
  ],
  deliverables: [
    "A repository with the source",
    "Instructions to run it, including how to supply the API key",
  ],
  criteria: ["Not visual design", "Component composition", "Best practices"],
  aiPolicy:
    "Not stated. Ask, or assume normal tool use is fine and that you must be able to explain every line in a follow-up call.",
  sourcePattern:
    "A two hour frontend screening task used for junior to mid roles. Rewritten as a pattern.",
  scopeNote:
    "Two hours, judged on composition and best practices, not on looks or feature count. Every extra is time taken from structure, states and the README.",
  ambiguities: [
    {
      id: "key",
      question:
        "The API key will be in a frontend-only app. Is exposing it in the browser acceptable for this test?",
      why: "An env variable in a frontend build still ships to the browser. There is no way to hide a key without a server.",
      strong:
        "Keeps the key out of the repo with an env variable, says in the README that it is still visible in the browser, and names the production fix (a small proxy).",
    },
    {
      id: "trigger",
      question:
        "When does conversion happen: on every change, after a pause in typing, or on a button press?",
      why: "The search-engine widget converts as you type. The free plan has a request quota.",
      strong: "Converts as the user types with a debounce, cancels stale requests, and says why.",
    },
    {
      id: "fields",
      question: "Which fields of the currencies response should label and identify an option?",
      why: "The brief hints at it directly. Picking the wrong identifier can make the convert call fail for some entries.",
      strong:
        "Calls the endpoint, reads the real response, and maps a stable code to the option value and a readable name to the label. Does not trust a tutorial or us over the actual JSON.",
    },
    {
      id: "currency-kinds",
      question:
        "Should the list include every entry the API returns, such as crypto or discontinued currencies, if those exist in the response?",
      why: "The list may be long and mixed. Check the endpoint's parameters and the response before deciding.",
      strong:
        "Inspects the response and the docs for a type filter, picks one behaviour, and states it.",
    },
    {
      id: "direction",
      question: 'Is the "to" value editable for reverse conversion, like the search-engine widget?',
      why: "The brief only asks for one direction. Two-way binding doubles the state logic.",
      strong: "One direction, read-only output. Lists reverse conversion as a next step.",
    },
    {
      id: "precision",
      question: "How many decimals should the result show?",
      why: "Currencies differ: some use two decimals, some none. Hardcoding two is wrong for part of the list.",
      strong:
        "Formats with Intl.NumberFormat using the currency code, and handles codes it does not know.",
    },
    {
      id: "defaults",
      question: "What is selected and shown on first load?",
      why: "An empty form with two blank selects is a poor first impression and an untested state.",
      strong:
        "Sensible defaults, for example two common currencies and an amount of 1, so the tool shows a result at once.",
    },
    {
      id: "tests-expected",
      question: "Are tests expected in two hours?",
      why: '"Best practices" usually includes tests even when the brief does not say so.',
      strong:
        "Writes a few tests for the pure parts (response mapping, input parsing) and says what else they would test.",
    },
  ],
  scope: [
    {
      id: "currencies",
      feature: "Fetch currencies and fill both selects, with loading and error states",
      hours: 0.4,
      tier: "must",
      why: "Requirement one, and the first place states matter.",
    },
    {
      id: "convert",
      feature: "Amount input and conversion call, with loading and error states",
      hours: 0.4,
      tier: "must",
      why: "The core of the task.",
    },
    {
      id: "composition",
      feature: "Split into small components and a data hook or service module",
      hours: 0.3,
      tier: "must",
      why: "Composition is the stated judging criterion.",
    },
    {
      id: "debounce-cancel",
      feature: "Debounce typing and cancel or ignore stale requests",
      hours: 0.25,
      tier: "must",
      why: "The best-practice item reviewers look for in any fetch-on-input task.",
    },
    {
      id: "input-edge",
      feature: "Handle empty, zero, negative and non-numeric amounts, and same from/to",
      hours: 0.2,
      tier: "must",
      why: "Cheap, and the first thing a reviewer types.",
    },
    {
      id: "readme",
      feature: "README: run steps, how to supply the key, decisions",
      hours: 0.2,
      tier: "must",
      why: "Without the key step the reviewer cannot run it.",
    },
    {
      id: "format",
      feature: "Format the result with Intl.NumberFormat",
      hours: 0.15,
      tier: "should",
      why: "Small effort, shows care for the domain.",
    },
    {
      id: "tests",
      feature: "Unit tests for mapping and input parsing",
      hours: 0.3,
      tier: "should",
      why: "Fits if the logic is already separated from components.",
    },
    {
      id: "swap",
      feature: "Swap button",
      hours: 0.15,
      tier: "should",
      why: "The search-engine widget has one and it is cheap. Only after the musts are solid.",
    },
    {
      id: "combobox",
      feature: "Searchable combobox instead of native selects",
      hours: 0.75,
      tier: "cut",
      why: "The brief says select boxes. An accessible combobox is hard to get right in the time.",
    },
    {
      id: "styling",
      feature: "Polished visual design, animations, dark mode",
      hours: 0.75,
      tier: "cut",
      why: "The brief says design is not judged.",
    },
    {
      id: "reverse",
      feature: "Two-way conversion (edit either side)",
      hours: 0.5,
      tier: "cut",
      why: "Not asked, and it complicates state.",
    },
    {
      id: "history",
      feature: "Rate history chart or saved conversions",
      hours: 1,
      tier: "cut",
      why: "Out of scope and out of time.",
    },
    {
      id: "proxy",
      feature: "Backend proxy to hide the key",
      hours: 0.75,
      tier: "cut",
      why: "Right for production, but the brief is frontend only. Document it instead.",
    },
  ],
  decisions: [
    {
      id: "api-key",
      question: "Where does the API key live in a frontend-only app?",
      options: [
        {
          id: "env-documented",
          label:
            "Env variable, example env file, and a README note that it still ships to the browser",
          when: "The brief is frontend only and the key is a free-plan key.",
          cost: "The key is visible in network requests to anyone who opens the app.",
          signals:
            "You know the limit of env variables in a frontend build and you say it before being asked.",
          edge: "Check the env file is in .gitignore before the first commit. A key in history stays there.",
        },
        {
          id: "proxy",
          label: "A small serverless function that adds the key",
          when: "You can set it up in ten minutes and it does not cost you the core task.",
          cost: "More moving parts for the reviewer to run. Time away from composition.",
          signals:
            "Production thinking. In a 2 hour test it can read as scope drift if anything else is unfinished.",
          edge: "An open proxy lets anyone spend your quota. It needs at least an allowlist of paths.",
        },
        {
          id: "hardcoded",
          label: "Key in the source",
          when: "Never in a repository.",
          cost: "The key is public forever once pushed.",
          signals: "An instant mark against best practices, which is half of the stated criteria.",
          edge: "Some API providers and code hosts scan public repos for leaked keys.",
        },
      ],
      followUp:
        'A colleague says "it is in .env so it is secret". What do you tell them, and how would you prove it in the browser?',
    },
    {
      id: "trigger",
      question: "When do you call the convert endpoint?",
      options: [
        {
          id: "debounce",
          label: "As the user types, debounced by a few hundred milliseconds",
          when: "You want the search-engine feel and to respect the quota.",
          cost: "A debounce and stale-request handling to write and explain.",
          signals:
            "You balance responsiveness and request count, and you can say what the delay costs the user.",
          edge: "Changing a select should convert at once, not after the debounce. Only typing needs the delay.",
        },
        {
          id: "every-key",
          label: "On every keystroke",
          when: "Not with a quota-limited API.",
          cost: "Typing 1000.50 sends seven requests, and responses can arrive out of order.",
          signals: "Missed a core frontend practice.",
          edge: "Without cancellation, a slow early response can overwrite the latest result.",
        },
        {
          id: "submit",
          label: "On a convert button or Enter",
          when: "You want the smallest, most predictable implementation.",
          cost: "Less like the reference widget.",
          signals: "Fine and defensible: one request per intent. Use a real form so Enter works.",
          edge: "After the user edits the amount, the shown result is stale until they submit again. Clear it or mark it.",
        },
      ],
      followUp:
        "The user types 1, 10, 100 quickly and the response for 10 arrives last. What does the screen show, and why?",
    },
    {
      id: "stale",
      question: "How do you stop an old response from replacing a newer one?",
      options: [
        {
          id: "abort",
          label: "AbortController: cancel the previous request when a new one starts",
          when: "You fetch by hand. It is built into fetch.",
          cost: "Handle the abort error so it does not show as a failure.",
          signals: "You know the platform tool for it.",
          edge: "An aborted request may still count against the API quota if it already reached the server.",
        },
        {
          id: "ignore",
          label: "Ignore stale results with a flag or request id in the effect cleanup",
          when: "Simple effects where cancelling is not needed.",
          cost: "The request still completes in the background.",
          signals: "Correct result on screen. Slightly weaker than aborting.",
          edge: "Loading state must follow the latest request, not whichever finished last.",
        },
        {
          id: "library",
          label: "Let a query library key requests by inputs",
          when: "You already use one and know its behaviour.",
          cost: "A dependency in a tiny app, and you must be able to explain what it does about races.",
          signals:
            'Good if you can explain the cache key. Weak if the answer is "the library handles it".',
          edge: "Check whether the library cancels the request or only ignores the result. Verify, do not assume.",
        },
      ],
      followUp: "Where in your code is the cleanup, and what would break if you deleted it?",
    },
    {
      id: "state",
      question: "Where does the state live?",
      options: [
        {
          id: "local-hook",
          label: "Local state in one container, with fetching in a custom hook",
          when: "Three inputs and one result. This is the size of the problem.",
          cost: "None worth naming at this scale.",
          signals:
            "You match the tool to the problem. Composition shows in small presentational components fed by one hook.",
          edge: "Derive what you can (is the form valid, the formatted result) instead of storing it.",
        },
        {
          id: "reducer",
          label: "A reducer for the form and request status",
          when: "You want explicit states: idle, loading, success, error.",
          cost: "More code for the same behaviour.",
          signals: "Shows you can model state transitions. Fine if it stays small.",
          edge: "A status enum prevents impossible combinations such as loading and error together.",
        },
        {
          id: "global-store",
          label: "A global store library",
          when: "Not for a single-screen widget.",
          cost: "Setup time and indirection with no second consumer.",
          signals: "Over-engineering, the opposite of what composition is asking for.",
          edge: "If you add it to show you know it, say so. Better: do not.",
        },
      ],
      followUp:
        "Which values in your component are stored and which are derived? Could any stored one be derived instead?",
    },
    {
      id: "fetching",
      question: "Fetch by hand or bring a query library, given two hours?",
      options: [
        {
          id: "by-hand",
          label: "fetch in a small API module and a custom hook",
          when: "Two endpoints. You want to show you understand loading, error and cancel.",
          cost: "You write the status handling yourself.",
          signals:
            "Fundamentals are visible in your own code, which is what a composition test wants to read.",
          edge: "Check response.ok. fetch does not reject on HTTP error statuses.",
        },
        {
          id: "query-lib",
          label: "A query library",
          when: "You use it daily and can set it up in minutes.",
          cost: "A dependency and provider setup. The reviewer sees less of your own handling.",
          signals: "Practical and current. Be ready to justify it for two calls.",
          edge: "The currencies list can be cached for the session. The conversion should not be shown stale without a sign.",
        },
      ],
      followUp:
        "What does your code do when the API returns HTTP 200 with an error body, or a 401 for a bad key?",
    },
    {
      id: "fields",
      question: "How do you decide which response fields to map?",
      options: [
        {
          id: "inspect",
          label:
            "Call both endpoints first, read the JSON, then write a mapping function with a type",
          when: "Always. The brief's hint points here.",
          cost: "Ten minutes before any UI exists.",
          signals:
            "You verify instead of assuming. A typed mapper also isolates the UI from the API shape.",
          edge: "Look for entries with missing or duplicate codes and decide what to do with them. The response is the authority, not this page.",
        },
        {
          id: "docs-only",
          label: "Map from the documentation without calling the API",
          when: "Only if you cannot get a key in time.",
          cost: "Docs and real responses can differ.",
          signals: "Risky. The first run may show undefined in the selects.",
          edge: "If you must, guard the mapper so a missing field does not crash the render.",
        },
        {
          id: "pass-through",
          label: "Use the raw response objects directly in components",
          when: "Not when composition is being judged.",
          cost: "Every component depends on the API's shape and naming.",
          signals: "No boundary between data and view.",
          edge: "A renamed field then breaks many files instead of one.",
        },
      ],
      followUp:
        "Which field is the option's value and which is its label? What did you see in the response that made you choose them?",
    },
    {
      id: "select-ui",
      question:
        "The list may hold well over a hundred currencies. Native select or a searchable combobox?",
      options: [
        {
          id: "native",
          label: "Native select elements, sorted, maybe with common currencies first",
          when: "The brief says select boxes and design is not judged.",
          cost: "Scrolling a long list. Type-ahead on a native select only matches the start of the label.",
          signals: "You read the brief and kept accessibility for free.",
          edge: "Put the code at the start of the label so keyboard type-ahead works by code.",
        },
        {
          id: "datalist",
          label: "An input with a datalist",
          when: "You want search with little code.",
          cost: "Free text needs validation, and behaviour differs between browsers.",
          signals: "A clever middle path if you handle invalid entries.",
          edge: "The typed text must map back to a valid code before you call convert.",
        },
        {
          id: "combobox",
          label: "A custom or library combobox",
          when: "Only with a well-tested accessible library and time to spare.",
          cost: "Easily 45 minutes, and a hand-made one usually fails keyboard and screen reader use.",
          signals: "Nice UX, but it spends time on what the brief says is not judged.",
          edge: "If keyboard navigation is broken, it is worse than the native select.",
        },
      ],
      followUp: "How does a keyboard-only user pick Japanese yen in your UI, step by step?",
    },
    {
      id: "tests",
      question: "What do you test in two hours?",
      options: [
        {
          id: "pure",
          label: "Pure functions: response mapping, amount parsing, formatting",
          when: "Logic is separated from components. Fifteen minutes.",
          cost: "The component wiring stays untested.",
          signals: "You know where tests are cheap and useful.",
          edge: 'Test the awkward inputs: empty string, "1,5", "-3", "abc", very large numbers.',
        },
        {
          id: "component",
          label: "One component test with the API mocked: type an amount, see a result",
          when: "You have the test setup ready from the scaffold.",
          cost: "Mocking fetch and timers for the debounce can take longer than the feature.",
          signals: "Strong when it works. A half-working test file is a negative.",
          edge: "Fake timers and debounce interact badly if you have not done it before.",
        },
        {
          id: "none",
          label: "No tests, and a README list of what you would test",
          when: "You ran out of time on the core task.",
          cost: '"Best practices" is a stated criterion.',
          signals: "Honest, but expect a lower mark on that criterion.",
          edge: "Even two tests on the parser change how the repo reads.",
        },
      ],
      followUp:
        "Which single input to your amount parser are you least sure about, and what does your code do with it?",
    },
  ],
  traps: [
    {
      id: "quota-burn",
      text: "A request on every keystroke uses up the free quota while you develop, and the reviewer gets errors.",
      fix: "Debounce, skip the call for empty or invalid amounts, and do not refetch the currency list on every render.",
    },
    {
      id: "bad-amount",
      text: "Empty, negative or non-numeric input produces NaN on screen or a failed API call.",
      fix: "Parse and validate before calling. Show nothing or a short hint for invalid input.",
    },
    {
      id: "same-currency",
      text: "Same currency on both sides still calls the API, or shows something odd.",
      fix: "Decide the behaviour: show the amount unchanged without a request, or let the API answer. Either is fine if deliberate.",
    },
    {
      id: "stale-overwrite",
      text: "A slow earlier response overwrites the result of a later input.",
      fix: "Abort the previous request or ignore it in the effect cleanup.",
    },
    {
      id: "no-key-doc",
      text: "The README does not say how to supply the API key, so the app fails on the reviewer's machine.",
      fix: "An example env file with the variable name, and one line in the README on where to get a key.",
    },
    {
      id: "one-big-component",
      text: "Everything sits in one component: fetching, state, markup.",
      fix: "Composition is the stated criterion. Split a currency select, an amount input, a result display and a data hook.",
    },
    {
      id: "ok-check",
      text: "HTTP errors are treated as success because fetch only rejects on network failure.",
      fix: "Check response.ok and the body's own error fields. Verify how this API reports a bad key.",
    },
    {
      id: "hardcoded-list",
      text: "Currencies are hardcoded instead of loaded from the endpoint.",
      fix: "The brief asks for the list to come from the API. Fetch it once and keep it for the session.",
    },
  ],
  poolTraps: ["committed-key", "no-states", "overbuilt", "no-run-steps"],
  rubric: [
    {
      id: "c-live",
      group: "correctness",
      text: "Both selects are filled from the currencies endpoint, and the result comes from the convert endpoint.",
      weight: 9,
    },
    {
      id: "c-race",
      group: "correctness",
      text: "Fast typing never leaves an outdated result on screen.",
      weight: 6,
    },
    {
      id: "c-split",
      group: "code quality",
      text: "API access, state and presentational components are in separate, small units.",
      weight: 9,
    },
    {
      id: "c-mapper",
      group: "code quality",
      text: "One typed mapping function turns the API response into the shape the UI uses.",
      weight: 5,
    },
    {
      id: "c-key-doc",
      group: "readme and setup",
      text: "README says how to get and supply the API key, and that it is visible in the browser.",
      weight: 7,
    },
    {
      id: "c-select-kb",
      group: "accessibility",
      text: "Selects and the amount input are labelled, and the result is announced or clearly associated.",
      weight: 3,
    },
  ],
  explain: [
    {
      id: "c-flow",
      question:
        "What happens between a keystroke in the amount field and the new number on screen?",
      covers:
        "State update, debounce, validation, request with the current inputs, cancel of the previous one, response mapping, formatting, render.",
    },
    {
      id: "c-key",
      question: "Can a visitor to your deployed app get your API key? How?",
      covers:
        "Yes: network tab or the bundle. Env variables in frontend builds are inlined at build time. The fix is a server-side proxy.",
    },
    {
      id: "c-components",
      question: "Why is the component tree split the way it is?",
      covers:
        "Each component's single job, which ones hold state and which only take props, and what you could reuse (one select component used twice).",
    },
    {
      id: "c-effect",
      question:
        "Show the effect or hook that fetches the conversion. What are its dependencies and its cleanup?",
      covers:
        "The inputs that trigger a refetch, why each is listed, what the cleanup cancels, and what bug appears without it.",
    },
    {
      id: "c-errors",
      question: "Turn your network off and type an amount. What happens?",
      covers:
        "The error state shown, that the previous result is cleared or marked stale, and how the user retries.",
    },
    {
      id: "c-format",
      question: "How do you format the result, and what about currencies with no decimals?",
      covers:
        "Intl.NumberFormat with the currency code picks the decimals. What you do for codes the formatter rejects.",
    },
  ],
});
