/**
 * @file src/lib/oa/briefs/index.ts
 * @desc The list of built-in take-home briefs and a lookup by id.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { briefText, poolText } from "../load";
import { fillBrief } from "../text";
import type { Brief, BriefCard, BriefShape } from "../types";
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

/** Every built-in brief's shape, in list order. */
const SHAPES: BriefShape[] = [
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

/** Ids of the built-in briefs, in list order. */
export const BRIEF_IDS = SHAPES.map((b) => b.id);

/**
 * Every built-in brief with its text in one locale.
 * @param locale - the page locale
 * @returns the briefs in list order
 */
export const loadBriefs = async (locale: string): Promise<Brief[]> => {
  const pool = await poolText(locale);
  return Promise.all(SHAPES.map(async (s) => fillBrief(s, await briefText(locale, s.id), pool)));
};

/**
 * Look up a built-in brief by id, with its text in one locale.
 * @param id - brief id
 * @param locale - the page locale
 * @returns the brief, or undefined when none matches
 */
export const loadBrief = async (id: string, locale: string): Promise<Brief | undefined> => {
  const shape = SHAPES.find((b) => b.id === id);
  if (!shape) return undefined;
  return fillBrief(shape, await briefText(locale, id), await poolText(locale));
};

/**
 * Reduce a brief to what the list page shows.
 * @param b - a built-in brief
 * @returns its card
 */
export const cardOf = (b: Brief): BriefCard => ({
  id: b.id,
  title: b.title,
  summary: b.summary,
  track: b.track,
  level: b.level,
  timeLimit: b.timeLimit,
  timeLabel: b.timeLabel,
  decisions: b.decisions.length,
  ambiguities: b.ambiguities.length,
});
