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

export const findBrief = (id: string) => BRIEFS.find((b) => b.id === id);
