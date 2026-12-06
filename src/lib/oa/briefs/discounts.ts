/**
 * @file src/lib/oa/briefs/discounts.ts
 * @desc Take-home brief: a native mobile checkout whose discount rules must be easy to
 *       change.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { define } from "../pools";

export const discounts = define({
  id: "mobile-checkout-discounts",
  title: "Mobile checkout with changeable discounts",
  track: "mobile",
  level: "mid",
  timeLimit: 480,
  timeLabel: "about 8 hours (no stated limit)",
  summary:
    "A native app: fetch a product list, let the user add and remove items, and show a total with promotions applied. The promotions will change often, so the pricing rules must be easy to swap.",
  stack: ["Swift or Kotlin, current stable toolchain", "No login, no real payment"],
  sections: [
    {
      heading: "Goal",
      body: "A small store app. The user picks products from a list loaded from a given JSON URL and sees what they will pay, with discounts applied and explained.",
    },
    {
      heading: "Requirements",
      items: [
        "Load products (code, name, price) from the given URL.",
        "Add and remove products, and show a checkout total.",
        "Promotion one: buy two of a certain product, pay for one.",
        "Promotion two: buy three or more of another product and each costs a reduced price.",
        "Show the user which discounts were applied and why.",
        "The team expects promotions to change often. Changing them should be easy.",
        "The code should be production ready, with a written explanation of your choices.",
      ],
    },
  ],
  deliverables: [
    "Repository with the app",
    "A written explanation of the solution and what you left out",
  ],
  criteria: [
    "Production readiness",
    "A design that absorbs changing discount rules",
    "Clarity of the experience for the user",
    "Reasoning about what you included and what you left out",
  ],
  aiPolicy: "Not stated. Ask or disclose.",
  sourcePattern:
    'A mobile take-home of the "hidden business rule" kind: a small pricing engine inside a simple app. Rewritten as a pattern.',
  scopeNote:
    "The app is small on purpose. The points are in the pricing design, the money arithmetic and the explanation, not in the number of screens.",
  ambiguities: [
    {
      id: "odd",
      question: "Under buy-two-pay-one, what do three or five items cost?",
      why: "The rule is stated for pairs. Odd counts are where implementations differ.",
      strong:
        "Charges for the pairs plus the single (three items: pay for two), writes it down, and tests 1 through 5.",
    },
    {
      id: "stack",
      question: "Can two promotions apply to the same item, or to the same cart?",
      why: 'Today the two promotions target different products. "They will change" means tomorrow they may overlap.',
      strong:
        "States the current policy (each product has at most one promotion), and designs so a combination policy has one obvious place to live.",
    },
    {
      id: "change",
      question:
        'What does "easy to change" mean: a code change in one place, or promotions delivered from a server with no release?',
      why: "Remote configuration is a much bigger design: a rule format, versioning, fallback.",
      strong:
        "Builds rule types in code behind one interface, driven by a small data description. Explains how that description could come from a server later.",
    },
    {
      id: "money",
      question: "What type and currency are prices, and how should they be rounded and shown?",
      why: "JSON prices are often decimals. Parsed into binary floats they produce totals like 19.999999.",
      strong:
        "Converts to integer minor units or a decimal type at the boundary, and formats with the platform's currency formatter.",
    },
    {
      id: "explain",
      question: "How much explanation of a discount does the user need?",
      why: 'The brief asks for "which and why". A single reduced total does not answer that.',
      strong:
        "Shows subtotal, one line per applied promotion with its name and amount saved, then the total.",
    },
    {
      id: "offline",
      question: "What happens when the product list cannot be loaded?",
      why: "Production readiness includes the network failing.",
      strong:
        "An error state with retry. Optionally the last loaded list from a cache, noted as a trade-off.",
    },
    {
      id: "persist",
      question: "Should the cart survive closing the app?",
      why: "Not stated. It adds storage and migration concerns.",
      strong:
        "Keeps it in memory through configuration changes and process recreation where the platform makes that cheap, and says persistence is out of scope.",
    },
  ],
  scope: [
    {
      id: "pricing",
      feature: "Pricing engine: rule interface, the two rules, integer money, unit tests",
      hours: 2,
      tier: "must",
      why: "The centre of the exercise.",
    },
    {
      id: "fetch",
      feature: "Product fetch with loading, error and retry",
      hours: 1,
      tier: "must",
      why: "Required, and where production readiness shows.",
    },
    {
      id: "cart-ui",
      feature: "Product list with add and remove, quantities",
      hours: 1.5,
      tier: "must",
      why: "Required.",
    },
    {
      id: "summary",
      feature: "Checkout summary: subtotal, each discount with its reason, total",
      hours: 1,
      tier: "must",
      why: "Required: the user must see which discounts applied and why.",
    },
    {
      id: "arch",
      feature: "Clear layering: data, domain, presentation, with dependencies injected",
      hours: 1,
      tier: "must",
      why: "Production readiness, and it makes the tests possible.",
    },
    {
      id: "writeup",
      feature: "Written explanation: choices, omissions, how to add a promotion",
      hours: 0.5,
      tier: "must",
      why: "A deliverable and a criterion.",
    },
    {
      id: "ui-tests",
      feature: "A UI or view-model test of the main flow",
      hours: 1,
      tier: "should",
      why: "Good evidence, after the pricing tests.",
    },
    {
      id: "a11y",
      feature: "Accessibility labels, dynamic type, dark mode check",
      hours: 0.75,
      tier: "should",
      why: "Cheap on native platforms and part of production quality.",
    },
    {
      id: "remote-rules",
      feature: "Promotions loaded from a remote config",
      hours: 3,
      tier: "cut",
      why: "There is no endpoint for it. Describe the path instead.",
    },
    {
      id: "persistence",
      feature: "Persistent cart, order history",
      hours: 2,
      tier: "cut",
      why: "Not asked.",
    },
    {
      id: "payment",
      feature: "Payment or login flow",
      hours: 3,
      tier: "cut",
      why: "Explicitly excluded.",
    },
  ],
  decisions: [
    {
      id: "rule-design",
      question: "How do you model promotions so they are easy to change?",
      options: [
        {
          id: "rule-interface",
          label:
            "A rule interface: given the cart lines, return the discounts it grants. One small class per rule type, configured by data (product code, thresholds, prices)",
          when: "Rules vary in kind, not only in numbers.",
          cost: "A little more structure than two if-statements.",
          signals:
            "Adding a promotion means adding a rule and registering it. The cart does not change.",
          edge: "Decide the order rules run in and whether one rule can see another's result.",
        },
        {
          id: "data-only",
          label:
            'A generic rule described fully by data, for example "buy N pay M" and "N or more at price P"',
          when: "Promotions are all variations of a few shapes.",
          cost: "A new shape still needs code, and a too-generic format becomes a small language.",
          signals: "Good if you stop at the two shapes you have and say so.",
          edge: "Validate the data. Buy 2 pay 3 should be rejected, not applied.",
        },
        {
          id: "inline",
          label: "Conditionals on product codes inside the cart total",
          when: "Not when change is a stated requirement.",
          cost: "Every promotion edit touches the cart, and tests cover everything at once.",
          signals: "The main requirement was missed.",
          edge: "It is the fastest to write, which is why it is the trap.",
        },
      ],
      followUp:
        'Marketing wants "10% off carts over a threshold" next week. What do you add, and what existing code do you touch?',
    },
    {
      id: "money-type",
      question: "How do you represent money?",
      options: [
        {
          id: "minor-int",
          label: "Integer minor units, converted once when parsing",
          when: "One currency with a fixed number of decimals.",
          cost: "A conversion at the edge and care with percentage discounts (rounding rules).",
          signals: "The standard safe choice.",
          edge: "Parse the JSON number as a decimal string or decimal type first. Going through a binary float can already lose a cent.",
        },
        {
          id: "decimal",
          label: "The platform's decimal type (Decimal, BigDecimal)",
          when: "You expect percentages or several currencies.",
          cost: "Slightly more verbose arithmetic, and explicit rounding modes.",
          signals: "Also correct. Say which rounding mode and why.",
          edge: "Constructing a decimal from a double carries the double's error. Construct from a string.",
        },
        {
          id: "double",
          label: "Double or Float",
          when: "Never for money.",
          cost: "Totals that are off by a cent or display long fractions.",
          signals: "A red flag to most reviewers.",
          edge: "Tests with round prices will not show the problem.",
        },
      ],
      followUp:
        "Show the line where a price from the JSON becomes your money type. What would go wrong if it passed through a double?",
    },
    {
      id: "architecture",
      question: "How much architecture does a two-screen app get?",
      options: [
        {
          id: "layered-light",
          label:
            "Three thin layers (data, domain, presentation) with the platform's standard state holder, and manual dependency injection",
          when: "A take-home that says production ready.",
          cost: "Some ceremony for a small app.",
          signals: "You can structure an app and you know when to stop.",
          edge: "The pricing engine should have no platform imports at all.",
        },
        {
          id: "full-stack",
          label: "Multi-module build, DI framework, coordinators, use-case class per action",
          when: "Only if it is fast for you and you can justify each piece.",
          cost: "Hours of setup, and more to explain.",
          signals: "Can impress, or can read as pattern display.",
          edge: "A reviewer may ask what each abstraction buys in this app.",
        },
        {
          id: "all-in-view",
          label: "Everything in the screen code",
          when: "Not for this brief.",
          cost: "Pricing cannot be tested without the UI.",
          signals: "Fails production readiness.",
          edge: "Even then, extract the pricing function.",
        },
      ],
      followUp:
        "Which part of your app could you move to a server or share with another platform without changing it?",
    },
    {
      id: "explain-ui",
      question: "How does the user learn which discounts applied?",
      options: [
        {
          id: "line-items",
          label:
            "Summary lines: subtotal, one line per promotion with name and amount saved, total",
          when: 'The clearest answer to "which and why".',
          cost: "The engine must return discounts as data, not only a final number.",
          signals: "Engine design and UI line up: discounts are first-class results.",
          edge: "When a promotion stops applying after a removal, the line should disappear without a jump in layout.",
        },
        {
          id: "badges",
          label: 'Badges on product rows, such as "2 for 1 applied"',
          when: "As an addition to summary lines.",
          cost: "More UI states per row.",
          signals: "Nice touch. Alone, it does not show the amounts.",
          edge: "Show a hint when the user is one item away from a discount only if you have time.",
        },
        {
          id: "total-only",
          label: "Only the discounted total",
          when: "Not for this brief.",
          cost: "Misses a stated requirement.",
          signals: "The requirement was not read closely.",
          edge: "The user cannot check the app's arithmetic.",
        },
      ],
      followUp: "What does your pricing function return, exactly? Why that shape?",
    },
  ],
  traps: [
    {
      id: "hardcoded-rules",
      text: "Discounts are conditionals on product codes inside the cart.",
      fix: "Move each promotion behind a rule interface and configure it with data.",
    },
    {
      id: "odd-count",
      text: "Three items under buy-two-pay-one are priced wrong.",
      fix: "Test quantities 1 to 5.",
    },
    {
      id: "float-money",
      text: "Money is held in floating point.",
      fix: "Integer minor units or a decimal type built from strings.",
    },
    {
      id: "order-dependent",
      text: "The total depends on the order items were added.",
      fix: "Price from quantities per product, and test two orders of the same cart.",
    },
    {
      id: "threshold-drop",
      text: "Removing an item below a threshold leaves the discount applied.",
      fix: "Recompute the whole price from the cart on every change. Do not adjust incrementally.",
    },
    {
      id: "no-why",
      text: "The total is discounted but nothing says which promotion applied.",
      fix: "Return discounts as named line items and render them.",
    },
    {
      id: "no-writeup",
      text: "No written explanation of choices and omissions.",
      fix: "It is a deliverable. Write it last, from your decision log.",
    },
  ],
  poolTraps: ["no-states", "no-run-steps", "overbuilt", "one-commit"],
  rubric: [
    {
      id: "d-rules",
      group: "correctness",
      text: "Both promotions are correct for quantities 0 to 5 and in any order of adding, with tests.",
      weight: 9,
    },
    {
      id: "d-swap",
      group: "code quality",
      text: "A new promotion can be added without editing the cart or the existing rules.",
      weight: 9,
    },
    {
      id: "d-money",
      group: "correctness",
      text: "No floating point is used for money anywhere, including JSON parsing.",
      weight: 6,
    },
    {
      id: "d-why",
      group: "accessibility",
      text: "Applied discounts are shown by name and amount, and read sensibly by a screen reader.",
      weight: 4,
    },
  ],
  explain: [
    {
      id: "d-add-rule",
      question: "Add a third promotion live: where do you put it?",
      covers:
        "The rule interface, the new rule type, the registration point, the tests you add, and that the cart is untouched.",
    },
    {
      id: "d-recompute",
      question: "What happens in your code when the user removes one item?",
      covers:
        "State change, full recomputation of pricing from quantities, the new result object, and the UI update.",
    },
    {
      id: "d-fail",
      question:
        "The product URL returns malformed JSON. What does the user see and what is logged?",
      covers: "Decoding error handling, the error state with retry, and no crash.",
    },
  ],
});
