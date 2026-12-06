/**
 * @file src/lib/oa/briefs/marketplace.ts
 * @desc Take-home brief: a full-stack game-key marketplace storefront with catalog,
 *       search, offers, checkout and sign-in.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { define } from "../pools";

export const marketplace = define({
  id: "game-key-marketplace",
  title: "Game-key marketplace storefront",
  track: "fullstack",
  level: "intern",
  timeLimit: 7 * 24 * 60,
  timeLabel: "7 days",
  summary:
    "Build a marketplace web app in the style of a well-known digital game-key store: catalog, homepage blocks, search, product page with seller offers, checkout and sign-in.",
  stack: [
    "React frontend, TypeScript preferred",
    "Backend in PHP or Go",
    "REST or GraphQL",
    "Any database",
    "Architecture, data model and scope are your call",
  ],
  sections: [
    {
      heading: "Goal",
      body: "A working storefront where a visitor can find a game, compare offers from several sellers, buy one and receive a digital key. It should look like the reference store.",
    },
    {
      heading: "Parts",
      items: [
        "Store catalog: browse all products, filter (for example platform, region, price), sort, and search by name.",
        "Homepage built from several blocks such as a banner, best sellers and deals. Each block gets its content from its own backend service or database. Nothing is hardcoded in the frontend.",
        "Search from anywhere on the site. It tolerates typos and partial names.",
        "Product page: details of the game plus offers from several sellers, so the buyer can compare.",
        "Checkout: cart, payment (simulated or a provider's test mode), then the buyer receives the digital key.",
        "Authentication: sign up and sign in. Checkout and order history need a signed-in user.",
        "Styling follows the reference store: colours, typography, spacing, components.",
      ],
    },
    {
      heading: "Main flow",
      body: "Homepage or search, then product page, cart, checkout (sign-in required), payment, and finally the order with its key.",
    },
    {
      heading: "Rules",
      items: [
        "The spec is vague on purpose. You choose the scope and you must be able to justify it.",
        "A few features done extensively beat many minimal ones.",
        "AI and agentic coding are strongly encouraged. The full agent chat log, prompts and responses, must be submitted. The team wants to see how you work with AI.",
        "You must be able to explain your code.",
      ],
    },
  ],
  deliverables: [
    "Link to the GitHub repository",
    "Public URL, deployed on a free tier",
    "Full agent chat history as a Markdown file or a link",
    "Nothing is evaluated if any of the three is missing",
  ],
  criteria: [
    "Depth over breadth: a few features done extensively",
    "Your scope and how well you justify it",
    "How you use AI, read from the chat log",
    "Whether you can explain the code",
    "Closeness to the reference store's look",
  ],
  aiPolicy:
    "Strongly encouraged, with the full chat log submitted. This is the opposite of most take-homes: hiding AI use here loses points, and so does shipping generated code you cannot explain.",
  sourcePattern:
    "Internship take-home from a digital goods marketplace. Rewritten as a pattern: no company wording is reproduced.",
  scopeNote:
    "The brief says a few features done extensively beat many minimal ones, and that you must justify your scope. Cutting is expected. Cutting without saying why is not.",
  ambiguities: [
    {
      id: "block-service",
      question:
        'What does "each block gets content from its own backend service" mean: separate endpoints or resolvers, or separately deployed microservices?',
      why: "It decides the whole architecture. Real microservices on a free tier in 7 days can eat the week. One backend with one module and one endpoint per block may be all they mean.",
      strong:
        "Asks. If no answer comes, picks separate modules behind separate endpoints, each with its own data source, and writes in the README how each could be split out and deployed alone.",
    },
    {
      id: "reference-fidelity",
      question: "How close must the styling be: pixel copy, or the same visual system?",
      why: "A pixel copy of every page costs days. Using the store's logo and artwork is also a rights problem.",
      strong:
        "Rebuilds the design tokens (colours, type scale, spacing, card and button shapes) and a few key components faithfully, with their own or free-licensed images and a placeholder brand name. States that choice.",
    },
    {
      id: "data-source",
      question: "Where does product data come from?",
      why: "Nothing is provided. You need dozens of games with platforms, regions, prices, sellers and keys for filters and search to mean anything.",
      strong:
        "Writes a seed script with realistic generated data, checks the licence of any images or dataset used, and makes the seed repeatable so the reviewer gets the same store.",
    },
    {
      id: "payment-depth",
      question: "Is a fake pay button enough, or do they want a provider's test mode?",
      why: "Both are allowed. A provider integration needs webhooks and a public URL and can take a day.",
      strong:
        "Decides by what they want to go deep on. Either way models the order states (pending, paid, failed) and handles failure and double submit.",
    },
    {
      id: "key-delivery",
      question: "How is the key delivered: shown on the order page, emailed, or both?",
      why: "Email needs a mail provider and deliverability on a free tier.",
      strong:
        "Shows the key on the order page behind sign-in and in order history. Mentions email as a next step.",
    },
    {
      id: "sellers",
      question:
        "Are sellers real users with their own accounts and dashboards, or only seeded data?",
      why: "A seller side doubles the app. The brief only describes the buyer flow.",
      strong: "Seeds sellers and offers. States that seller onboarding is out of scope and why.",
    },
    {
      id: "search-scope",
      question:
        "Does typo tolerance apply to names only, and does search need suggestions as you type?",
      why: "Instant suggestions add debouncing, cancellation and a dropdown with keyboard support.",
      strong:
        "Makes name search typo tolerant on the server first. Adds suggestions only if search is one of the features they chose to do extensively.",
    },
    {
      id: "stock",
      question: "What happens when an offer runs out of keys, or two buyers want the last one?",
      why: "This is the one place where a real correctness bug (selling a key twice) can happen.",
      strong:
        "Treats each key as a row that can be assigned once, inside a transaction. Shows out-of-stock in the UI.",
    },
    {
      id: "regions-currency",
      question: "One currency or many? Does region restrict who can buy?",
      why: "Multi-currency pricing and region locks are deep topics that the brief only hints at through the filters.",
      strong:
        "One currency, stored as integer minor units. Region is a filterable attribute of the product, not an enforcement rule. Says so.",
    },
    {
      id: "chat-log",
      question:
        "What counts as the full agent chat history when work spans several tools and sessions?",
      why: "It is a hard requirement. A log you cannot reconstruct means no evaluation.",
      strong:
        "Exports every session from the first prompt, keeps them in the repo in date order, and does not edit them beyond removing secrets.",
    },
    {
      id: "deadline",
      question:
        "Does the 7 days end at a fixed time, and must the deployed site stay up afterwards?",
      why: "Free-tier services sleep or expire. The review may happen a week later.",
      strong:
        "Asks when it will be reviewed. Notes cold-start time in the README and checks the URL logged out before sending.",
    },
  ],
  scope: [
    {
      id: "data-model",
      feature: "Data model and repeatable seed (products, sellers, offers, keys)",
      hours: 4,
      tier: "must",
      why: "Everything else reads from it. A thin seed makes filters, search and comparison look empty.",
    },
    {
      id: "catalog",
      feature: "Catalog with filters, sort and pagination reflected in the URL",
      hours: 5,
      tier: "must",
      why: "Named first in the brief and the easiest place to show depth.",
    },
    {
      id: "search",
      feature: "Typo-tolerant search, reachable from every page",
      hours: 5,
      tier: "must",
      why: "A stated requirement with a clear technical question behind it. Good material for the explain round.",
    },
    {
      id: "product-page",
      feature: "Product page with offers from several sellers",
      hours: 3,
      tier: "must",
      why: "It is step two of the main flow and shows the product versus offer model.",
    },
    {
      id: "auth",
      feature: "Sign up, sign in, gated checkout and order history",
      hours: 4,
      tier: "must",
      why: "The flow requires it. Keep it plain and correct.",
    },
    {
      id: "cart-checkout",
      feature: "Cart, simulated payment, key allocation, order page",
      hours: 7,
      tier: "must",
      why: "The end of the flow. Key allocation is where correctness shows.",
    },
    {
      id: "homepage-blocks",
      feature: "Homepage blocks, each from its own endpoint or service",
      hours: 4,
      tier: "must",
      why: "The brief is explicit that nothing is hardcoded. This is the item reviewers will check first.",
    },
    {
      id: "styling",
      feature: "Design tokens and core components matching the reference",
      hours: 5,
      tier: "must",
      why: "Stated requirement. Tokens first, then the pages on the main flow.",
    },
    {
      id: "deploy",
      feature: "Free-tier deployment of frontend, backend and database",
      hours: 3,
      tier: "must",
      why: "A missing URL means no evaluation. Do it on day one.",
    },
    {
      id: "readme-log",
      feature: "README with scope justification, plus the chat log export",
      hours: 2,
      tier: "must",
      why: "Both are gates: the log is a deliverable and the justification is asked for.",
    },
    {
      id: "tests",
      feature: "Tests for key allocation, price math and search matching",
      hours: 4,
      tier: "should",
      why: "Not requested, but it is the proof behind your claims about the risky parts.",
    },
    {
      id: "anon-cart",
      feature: "Anonymous cart that merges on sign-in",
      hours: 3,
      tier: "should",
      why: "Makes the flow feel right, since sign-in comes at checkout. Cuttable by forcing sign-in before adding.",
    },
    {
      id: "suggest",
      feature: "Search suggestions as you type",
      hours: 4,
      tier: "should",
      why: "Good depth if search is one of your chosen features. Otherwise skip.",
    },
    {
      id: "provider-pay",
      feature: "Payment provider test mode with webhook",
      hours: 7,
      tier: "cut",
      why: "Simulated is allowed. Take this only if payments are what you chose to go deep on.",
    },
    {
      id: "microservices",
      feature: "Separately deployed service per homepage block",
      hours: 12,
      tier: "cut",
      why: "Free tiers and 7 days make this the most likely way to lose the week. Separate modules and endpoints satisfy the sentence.",
    },
    {
      id: "seller-dash",
      feature: "Seller accounts and dashboard",
      hours: 12,
      tier: "cut",
      why: "Not in the described flow.",
    },
    {
      id: "email",
      feature: "Email delivery of keys and receipts",
      hours: 4,
      tier: "cut",
      why: "The order page delivers the key. Email adds a provider and little signal.",
    },
    {
      id: "reviews-wishlist",
      feature: "Reviews, wishlist, multi-currency",
      hours: 10,
      tier: "cut",
      why: "Many minimal features is exactly what the brief warns against.",
    },
  ],
  decisions: [
    {
      id: "block-arch",
      question: 'How do you read "each homepage block has its own backend service"?',
      options: [
        {
          id: "endpoints",
          label: "One backend, one module and endpoint (or resolver) per block",
          when: "You have a week, a free tier, and want time left for depth elsewhere.",
          cost: "A strict reader may say it is not separate services. You need the README to argue the boundary.",
          signals:
            "You can separate concerns without paying for distribution. Strong if each block has its own data access and can fail alone.",
          edge: "If one block's query fails, the homepage must still render the others. Otherwise the separation is only in the folder names.",
        },
        {
          id: "microservices",
          label: "Separately deployed services behind a gateway",
          when: "You already deploy multi-service setups quickly, or the role is backend or platform leaning.",
          cost: "Several deploys, several cold starts, service discovery and CORS. Easily two days.",
          signals:
            "Ambition and infra skill, if it works at review time. If the homepage is slow or half empty because one service is asleep, it reads as poor judgment.",
          edge: "Free tiers often allow one always-on service or none. Three sleeping services means a 30 second homepage.",
        },
        {
          id: "bff",
          label: "A few data services plus one aggregating homepage endpoint",
          when: "You want the frontend to make one request and still keep per-block ownership on the backend.",
          cost: "The aggregator must handle partial failure and timeouts per block.",
          signals: "You thought about the client's request count and about failure isolation.",
          edge: "One request means the slowest block delays all of them unless you stream or set a per-block timeout.",
        },
      ],
      followUp:
        "The deals service is down. What exactly does the homepage show, and where in your code is that decided?",
    },
    {
      id: "api-style",
      question: "REST or GraphQL?",
      options: [
        {
          id: "rest",
          label: "REST",
          when: "You know it well and the resources are plain: products, offers, cart, orders.",
          cost: "The homepage needs several calls, or a purpose-built aggregate endpoint.",
          signals:
            "A safe choice. The signal comes from consistency: status codes, error shape, pagination, filtering parameters.",
          edge: "Filter and sort parameters need validation and an allowlist, or sort becomes an injection point.",
        },
        {
          id: "graphql",
          label: "GraphQL",
          when: "You have used it before. The homepage with independent blocks maps well to independent resolvers.",
          cost: "Schema, resolvers, N+1 queries on product to offers, and client setup. A real learning cost if it is new to you.",
          signals:
            "Fits the block-per-service sentence neatly. Weak if you cannot explain N+1 and how you batch.",
          edge: "Per-field errors let one block fail while others load, but only if the client handles partial data.",
        },
      ],
      followUp:
        "Show how the product list with its cheapest offer per product is fetched. How many database queries run for a page of 24 products?",
    },
    {
      id: "backend-lang",
      question: "PHP or Go for the backend?",
      options: [
        {
          id: "php",
          label: "PHP, likely with a framework",
          when: "You know it, or you want auth, ORM, migrations and validation ready on day one.",
          cost: "Framework conventions to learn if you are new. Some free hosts need a container for it.",
          signals:
            "Speed to a complete product. You should still be able to explain what the framework does on a request.",
          edge: "Check your chosen free host runs your PHP version and lets you run migrations.",
        },
        {
          id: "go",
          label: "Go",
          when: "You know it, or the team's stack is Go and you want to show that.",
          cost: "More code by hand: routing, auth, validation, queries.",
          signals: "Comfort with fundamentals and concurrency. Risky if the week goes to plumbing.",
          edge: "A single static binary is easy to deploy and starts fast, which helps with cold starts.",
        },
        {
          id: "stronger",
          label: "Whichever of the two you are stronger in, stated plainly",
          when: "You are clearly better in one. With AI assistance allowed, you must still explain every file.",
          cost: "You may miss the chance to match the team's main language.",
          signals:
            "Self-knowledge. The explain round goes far better in a language you can read fluently.",
          edge: "If you pick the unfamiliar one, budget time to read what the agent wrote, not only to run it.",
        },
      ],
      followUp:
        "Trace one request through your backend, from the router to the SQL and back, naming each file.",
    },
    {
      id: "search-impl",
      question: "How do you make search tolerate typos and partial names?",
      options: [
        {
          id: "trigram",
          label:
            "Trigram similarity in the database (for example the pg_trgm extension in Postgres)",
          when: "You already use Postgres and the catalog is thousands of rows, not millions.",
          cost: "Enable the extension, add an index, tune a similarity threshold. Verify your free database host allows the extension.",
          signals: "You get a lot from the database you already have, with no extra service.",
          edge: "Very short queries (one or two letters) produce few trigrams. Fall back to prefix match for those.",
        },
        {
          id: "app-distance",
          label: "Edit distance computed in application code",
          when: "Tiny catalog, or a database without fuzzy matching.",
          cost: "Scans every name per query. Fine for 200 products, not for 200,000.",
          signals:
            "You understand the algorithm. State the size limit yourself before the reviewer does.",
          edge: "Plain edit distance handles typos but not partial names. You need prefix or substring matching alongside it.",
        },
        {
          id: "engine",
          label: "A search engine such as Meilisearch or Typesense",
          when: "Search is one of the features you chose to do extensively and you can host it.",
          cost: "Another service to deploy and keep in sync with the database. Free hosting for it may be limited.",
          signals:
            "Best results and ranking out of the box. The question becomes how you index and what happens when it is down.",
          edge: "A new product must reach the index. Decide whether that happens on write, on a schedule, or at seed time only.",
        },
        {
          id: "client-fuzzy",
          label: "Fuzzy matching in the browser over the full product list",
          when: "Almost never for a marketplace. Only if the catalog is tiny and you say so.",
          cost: "Ships the whole catalog to every visitor and cannot page.",
          signals: "Reads as avoiding the backend half of a fullstack test.",
          edge: "It also bypasses the instruction that content comes from backend services.",
        },
      ],
      followUp:
        'A user types "cyberpnk 2". Walk through how your search turns that into ranked results, and what the ranking is based on.',
    },
    {
      id: "product-offer-model",
      question: "How do you model products, sellers' offers and keys?",
      options: [
        {
          id: "three-tables",
          label: "Product, offer (seller, price, region) and key as separate tables",
          when: "The default for a marketplace: one game, many sellers, each with stock.",
          cost: "More joins, and list pages need the cheapest offer per product.",
          signals:
            "You saw that price belongs to the offer, not the product, and that stock is a count of unsold keys.",
          edge: "Cheapest-offer per product is a classic slow query. Know whether you compute it per request or store it.",
        },
        {
          id: "offer-stock-count",
          label: "Product and offer tables, with stock as a number on the offer",
          when: "You want to simplify and generate the key at purchase time.",
          cost: "Decrementing a counter safely under concurrency still needs care, and generated keys are less like the real domain.",
          signals: "A reasonable simplification if you explain it. Less to show on allocation.",
          edge: "A counter can go negative without a constraint or a conditional update.",
        },
        {
          id: "flat",
          label: "One product table with a single price and seller",
          when: "Not for this brief.",
          cost: "The product page cannot compare sellers, which is a stated requirement.",
          signals: "You did not read the product page requirement.",
          edge: "Migrating from flat to offers later touches every query.",
        },
      ],
      followUp: "Which column holds the price, in what type and unit, and why not a float?",
    },
    {
      id: "key-allocation",
      question: "How is a key assigned to an order at payment?",
      options: [
        {
          id: "tx-lock",
          label:
            "In one database transaction: select an unsold key with a row lock, mark it sold, attach it to the order",
          when: "Relational database, and the key must be picked and marked in one step.",
          cost: "You must understand your database's locking. In Postgres, SELECT ... FOR UPDATE SKIP LOCKED is the usual tool: verify the syntax for yours.",
          signals: "You know where the race is and closed it at the database.",
          edge: "If payment confirmation can arrive twice, the allocation must check that the order is not already fulfilled.",
        },
        {
          id: "conditional-update",
          label: "A single conditional UPDATE that claims one unsold key and returns it",
          when: "You want one statement with no explicit lock handling.",
          cost: "Slightly tricky SQL. Zero rows updated means out of stock and must be handled.",
          signals: "Same correctness with less ceremony, if you can explain why it is atomic.",
          edge: "Out of stock after payment needs a path: refund state or a different offer.",
        },
        {
          id: "app-check",
          label: "Read a free key in code, then write it as sold",
          when: "Never under concurrency.",
          cost: "Two buyers can read the same key before either writes.",
          signals: "The double-sell bug. Reviewers look for exactly this.",
          edge: "It passes every manual test, because you are one user clicking once.",
        },
      ],
      followUp:
        "The payment callback fires twice for the same order. Show why the buyer still gets exactly one key.",
    },
    {
      id: "auth-session",
      question: "How do you keep users signed in?",
      options: [
        {
          id: "cookie-session",
          label: "Server-side session, httpOnly cookie",
          when: "Frontend and backend are served from the same site, or you can set that up.",
          cost: "A session store, plus CSRF protection on state-changing requests.",
          signals: "The conservative default. Script on the page cannot read the session id.",
          edge: "Frontend and backend on different free-tier domains makes the cookie third-party. SameSite=None; Secure and CORS with credentials are needed, and some browsers block it anyway.",
        },
        {
          id: "jwt-cookie",
          label: "JWT in an httpOnly cookie",
          when: "You want stateless checks and still keep the token away from scripts.",
          cost: "Revocation and expiry handling. The same cross-site cookie issues.",
          signals:
            "Fine if you can say what stateless buys you here. Often it buys nothing at this size.",
          edge: "Sign out does not invalidate a token that was copied before.",
        },
        {
          id: "jwt-storage",
          label: "JWT in localStorage, sent in the Authorization header",
          when: "Cross-domain free-tier deploys where cookies fight you.",
          cost: "Any script injection can read the token.",
          signals:
            "Common and it works. Reviewers will ask about XSS, so have the answer and say it is a trade for deploy simplicity.",
          edge: "Keep expiry short and never render unescaped user content.",
        },
      ],
      followUp:
        "Your frontend and API are on different domains on the free tier. What did that change about your auth, and what would you do with one domain?",
    },
    {
      id: "payment",
      question: "Simulated payment or a provider's test mode?",
      options: [
        {
          id: "simulated",
          label: "Simulated payment endpoint with success and failure paths",
          when: "Payment is not one of your deep features.",
          cost: "No evidence of working with a real provider.",
          signals:
            "Good focus, if the order state machine is real: pending, paid, failed, and fulfilment only after paid.",
          edge: "Let the reviewer trigger a failure (a test card number or a toggle), or the failure path is invisible.",
        },
        {
          id: "provider",
          label: "A provider's test mode with a signed webhook",
          when: "You want checkout to be the feature you did extensively.",
          cost: "Webhook endpoint, signature verification, idempotent fulfilment, and provider keys on the deployed site.",
          signals: "You know the browser redirect is not proof of payment.",
          edge: "Free-tier backends that sleep can miss or delay webhooks. Providers retry, so fulfilment must be idempotent.",
        },
      ],
      followUp:
        "Where exactly does an order change from pending to paid, and what stops a user from calling that step themselves?",
    },
    {
      id: "ai-log",
      question: "How do you handle the required AI chat log?",
      options: [
        {
          id: "as-you-go",
          label: "Export every session as you go, commit it with the code it produced",
          when: "Always, from the first prompt.",
          cost: "A few minutes per session and a habit to keep.",
          signals:
            "The log lines up with the commit history, so the reviewer can see how you directed the work.",
          edge: "Scrub secrets you pasted. Do not edit anything else: a cleaned-up log reads as hiding.",
        },
        {
          id: "end-export",
          label: "Export everything at the end",
          when: "Only if your tool keeps complete history reliably.",
          cost: "Sessions get lost, compacted or cleared. A missing log means no evaluation.",
          signals: "Neutral if complete. Fatal if partial.",
          edge: "Multiple tools means multiple exports. List them in the README.",
        },
        {
          id: "curated",
          label: "Submit a tidy summary of prompts instead of the raw log",
          when: "Not when the brief says full history with prompts and responses.",
          cost: "Fails the stated deliverable.",
          signals: "You did not follow the one unusual instruction in the brief.",
          edge: "A short summary on top of the raw log is welcome. A summary instead of it is not.",
        },
      ],
      followUp:
        "Open a file the agent wrote largely alone. Explain what it does and one thing you changed or rejected in it.",
    },
  ],
  traps: [
    {
      id: "hardcoded-home",
      text: "Homepage banner, best sellers or deals are hardcoded in the frontend.",
      fix: "Every block renders from a backend response. Check by changing the seed and reloading.",
    },
    {
      id: "cannot-explain",
      text: "The code works but you cannot explain a file the agent wrote.",
      fix: "Read every file before submitting. Rewrite or delete what you cannot explain.",
    },
    {
      id: "sleeping-db",
      text: "The free-tier database or backend is asleep or expired when the reviewer opens the link.",
      fix: "Know the idle policy of your host. State cold-start time in the README and check the link logged out on the day.",
    },
    {
      id: "double-sell",
      text: "The same key can be sold twice under concurrent checkouts.",
      fix: "Allocate inside a transaction or a single conditional update, and test it with two parallel requests.",
    },
    {
      id: "float-price",
      text: "Prices stored or summed as floats.",
      fix: "Integer minor units in the database and in math. Format only at display.",
    },
    {
      id: "filters-not-url",
      text: "Filters, sort and page are not in the URL, so reload and back lose them.",
      fix: "Read list state from the query string and write to it on change.",
    },
    {
      id: "no-empty",
      text: "No empty or error states: zero search results, out of stock, failed payment.",
      fix: "List each state of each page on the main flow and render all of them.",
    },
    {
      id: "brand-assets",
      text: "The reference store's logo, name and artwork are copied wholesale.",
      fix: "Match the visual system with your own name and free-licensed or generated images. Credit sources.",
    },
    {
      id: "no-scope-reason",
      text: "Scope was cut with no written justification, though the brief asks for one.",
      fix: "A short table in the README: built, cut, why.",
    },
    {
      id: "gate-client-only",
      text: "Checkout and order history are gated only in the frontend router.",
      fix: "The API must check the session on every order endpoint and return only that user's orders.",
    },
  ],
  poolTraps: ["missing-deliverable", "committed-key", "no-run-steps", "one-commit"],
  rubric: [
    {
      id: "m-flow",
      group: "correctness",
      text: "Search or homepage to product, cart, sign-in, payment and key works on the deployed site.",
      weight: 10,
    },
    {
      id: "m-no-hardcode",
      group: "correctness",
      text: "Every homepage block is served by its own backend endpoint or service.",
      weight: 7,
    },
    {
      id: "m-one-key",
      group: "correctness",
      text: "A key can never be assigned to two orders, and you have a test or script that shows it.",
      weight: 7,
    },
    {
      id: "m-typo",
      group: "correctness",
      text: "Search finds a product from a misspelt and from a partial name.",
      weight: 5,
    },
    {
      id: "m-authz",
      group: "security",
      text: "Order endpoints check the session server-side and never return another user's orders or keys.",
      weight: 7,
    },
    {
      id: "m-passwords",
      group: "security",
      text: "Passwords are hashed with a password hashing function (bcrypt, argon2), never stored or logged in plain text.",
      weight: 5,
    },
    {
      id: "m-log",
      group: "deliverables",
      text: "The full agent chat log is in the repo or linked, complete from the first session.",
      weight: 10,
    },
    {
      id: "m-url",
      group: "deliverables",
      text: "The public URL loads logged out, and the README states the cold-start delay if there is one.",
      weight: 8,
    },
    {
      id: "m-scope",
      group: "readme and setup",
      text: "README justifies the scope: what was built in depth, what was cut, and why.",
      weight: 7,
    },
  ],
  explain: [
    {
      id: "m-block",
      question:
        "How is one homepage block served, from database to pixels? What would it take to deploy that block's backend separately?",
      covers:
        "The module boundary, its own query, the endpoint or resolver, the component that renders it, and what is shared (auth, database connection) that a split would need to untangle.",
    },
    {
      id: "m-search",
      question: 'Why does your search find "wicher" when the product is "Witcher"?',
      covers:
        "The actual matching technique (trigrams, edit distance or the engine's typo tolerance), the threshold, how results are ranked, and what happens for one or two letter queries.",
    },
    {
      id: "m-race",
      question: "Two buyers pay for the last key at the same moment. What happens in your code?",
      covers:
        "The transaction or conditional update, which request wins, what the loser sees, and what state the loser's order ends in.",
    },
    {
      id: "m-money",
      question: "How is a cart total calculated and where?",
      covers:
        "Integer minor units, computed on the server from current offer prices rather than trusted from the client, and what happens if a price changed since the item was added.",
    },
    {
      id: "m-auth",
      question:
        "What happens on the server when a signed-out user requests an order page URL directly?",
      covers:
        "The middleware or guard that checks the session, the status code returned, the redirect on the client, and the ownership check on the order id.",
    },
    {
      id: "m-ai",
      question:
        "Show a point in the chat log where the agent was wrong. How did you notice and what did you do?",
      covers:
        "A concrete case: a bug, an over-engineered design or a security hole, how you caught it (test, reading, running it) and the corrected prompt or manual fix.",
    },
    {
      id: "m-filters",
      question: "How do filters reach the database?",
      covers:
        "Query string to validated parameters to a parameterised query, with an allowlist for sort columns. Pagination and the total count.",
    },
    {
      id: "m-depth",
      question:
        "Which features did you choose to do extensively, and what makes them extensive rather than minimal?",
      covers:
        "Two or three features with specifics: edge cases handled, states covered, tests, performance thought. And an honest list of what stayed minimal.",
    },
  ],
});
