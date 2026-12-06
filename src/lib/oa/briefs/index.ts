/**
 * @file src/lib/oa/briefs/index.ts
 * @desc The list of built-in take-home briefs and a lookup by id.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Brief } from "../types";
import { converter } from "./converter";
import { discounts } from "./discounts";
import { fxProxy } from "./fx-proxy";
import { marketplace } from "./marketplace";
import { orderApi } from "./order-api";
import { polledSearch } from "./polled-search";
import { rover } from "./rover";
import { sessionize } from "./sessionize";
import { threeTier } from "./three-tier";
import { toll } from "./toll";
import { tripMetrics } from "./trip-metrics";

export const BRIEFS: Brief[] = [
  marketplace,
  converter,
  polledSearch,
  toll,
  fxProxy,
  orderApi,
  tripMetrics,
  discounts,
  sessionize,
  threeTier,
  rover,
];

/**
 * Look up a built-in brief by id.
 * @param id - brief id
 * @returns the brief, or undefined when none matches
 */
export const findBrief = (id: string) => BRIEFS.find((b) => b.id === id);
