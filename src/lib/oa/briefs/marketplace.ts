/**
 * @file src/lib/oa/briefs/marketplace.ts
 * @desc Take-home brief: a full-stack game-key marketplace storefront with catalog,
 *       search, offers, checkout and sign-in.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { BriefShape } from "../types";

export const marketplace: BriefShape = {
  id: "game-key-marketplace",
  track: "fullstack",
  level: "intern",
  timeLimit: 10080,
  poolTraps: ["missing-deliverable", "committed-key", "no-run-steps", "one-commit"],
  ambiguities: [
    {
      id: "block-service",
    },
    {
      id: "reference-fidelity",
    },
    {
      id: "data-source",
    },
    {
      id: "payment-depth",
    },
    {
      id: "key-delivery",
    },
    {
      id: "sellers",
    },
    {
      id: "search-scope",
    },
    {
      id: "stock",
    },
    {
      id: "regions-currency",
    },
    {
      id: "chat-log",
    },
    {
      id: "deadline",
    },
  ],
  scope: [
    {
      id: "data-model",
      hours: 4,
      tier: "must",
    },
    {
      id: "catalog",
      hours: 5,
      tier: "must",
    },
    {
      id: "search",
      hours: 5,
      tier: "must",
    },
    {
      id: "product-page",
      hours: 3,
      tier: "must",
    },
    {
      id: "auth",
      hours: 4,
      tier: "must",
    },
    {
      id: "cart-checkout",
      hours: 7,
      tier: "must",
    },
    {
      id: "homepage-blocks",
      hours: 4,
      tier: "must",
    },
    {
      id: "styling",
      hours: 5,
      tier: "must",
    },
    {
      id: "deploy",
      hours: 3,
      tier: "must",
    },
    {
      id: "readme-log",
      hours: 2,
      tier: "must",
    },
    {
      id: "tests",
      hours: 4,
      tier: "should",
    },
    {
      id: "anon-cart",
      hours: 3,
      tier: "should",
    },
    {
      id: "suggest",
      hours: 4,
      tier: "should",
    },
    {
      id: "provider-pay",
      hours: 7,
      tier: "cut",
    },
    {
      id: "microservices",
      hours: 12,
      tier: "cut",
    },
    {
      id: "seller-dash",
      hours: 12,
      tier: "cut",
    },
    {
      id: "email",
      hours: 4,
      tier: "cut",
    },
    {
      id: "reviews-wishlist",
      hours: 10,
      tier: "cut",
    },
  ],
  decisions: [
    {
      id: "block-arch",
      options: [
        {
          id: "endpoints",
        },
        {
          id: "microservices",
        },
        {
          id: "bff",
        },
      ],
    },
    {
      id: "api-style",
      options: [
        {
          id: "rest",
        },
        {
          id: "graphql",
        },
      ],
    },
    {
      id: "backend-lang",
      options: [
        {
          id: "php",
        },
        {
          id: "go",
        },
        {
          id: "stronger",
        },
      ],
    },
    {
      id: "search-impl",
      options: [
        {
          id: "trigram",
        },
        {
          id: "app-distance",
        },
        {
          id: "engine",
        },
        {
          id: "client-fuzzy",
        },
      ],
    },
    {
      id: "product-offer-model",
      options: [
        {
          id: "three-tables",
        },
        {
          id: "offer-stock-count",
        },
        {
          id: "flat",
        },
      ],
    },
    {
      id: "key-allocation",
      options: [
        {
          id: "tx-lock",
        },
        {
          id: "conditional-update",
        },
        {
          id: "app-check",
        },
      ],
    },
    {
      id: "auth-session",
      options: [
        {
          id: "cookie-session",
        },
        {
          id: "jwt-cookie",
        },
        {
          id: "jwt-storage",
        },
      ],
    },
    {
      id: "payment",
      options: [
        {
          id: "simulated",
        },
        {
          id: "provider",
        },
      ],
    },
    {
      id: "ai-log",
      options: [
        {
          id: "as-you-go",
        },
        {
          id: "end-export",
        },
        {
          id: "curated",
        },
      ],
    },
  ],
  traps: [
    {
      id: "hardcoded-home",
    },
    {
      id: "cannot-explain",
    },
    {
      id: "sleeping-db",
    },
    {
      id: "double-sell",
    },
    {
      id: "float-price",
    },
    {
      id: "filters-not-url",
    },
    {
      id: "no-empty",
    },
    {
      id: "brand-assets",
    },
    {
      id: "no-scope-reason",
    },
    {
      id: "gate-client-only",
    },
  ],
  rubric: [
    {
      id: "m-flow",
      group: "correctness",
      weight: 10,
    },
    {
      id: "m-no-hardcode",
      group: "correctness",
      weight: 7,
    },
    {
      id: "m-one-key",
      group: "correctness",
      weight: 7,
    },
    {
      id: "m-typo",
      group: "correctness",
      weight: 5,
    },
    {
      id: "m-authz",
      group: "security",
      weight: 7,
    },
    {
      id: "m-passwords",
      group: "security",
      weight: 5,
    },
    {
      id: "m-log",
      group: "deliverables",
      weight: 10,
    },
    {
      id: "m-url",
      group: "deliverables",
      weight: 8,
    },
    {
      id: "m-scope",
      group: "readme and setup",
      weight: 7,
    },
  ],
  explain: [
    {
      id: "m-block",
    },
    {
      id: "m-search",
    },
    {
      id: "m-race",
    },
    {
      id: "m-money",
    },
    {
      id: "m-auth",
    },
    {
      id: "m-ai",
    },
    {
      id: "m-filters",
    },
    {
      id: "m-depth",
    },
  ],
};
