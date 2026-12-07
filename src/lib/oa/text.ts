/**
 * @file src/lib/oa/text.ts
 * @desc Joins a brief's shape with its text. Text files mirror the shape: lists of items with an
 *       id become objects keyed by id, other lists stay lists, and plain text fields sit where
 *       the shape has none. Brief text is plain text, not ICU messages.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { define } from "./pools";
import type { Brief, BriefShape } from "./types";

/** Nested text, as read from a brief's JSON file. */
export type TextTree = { [key: string]: string | string[] | TextTree | TextTree[] };

/** The shared pool's text: rubric, explain, traps and decisions by id, topic names, and the
 *  custom brief's fixed text. */
export type PoolText = TextTree & {
  topics: Record<string, string>;
  custom: TextTree & { title: string; summary: string; noTopics: string };
};

const isObj = (x: unknown): x is Record<string, unknown> =>
  !!x && typeof x === "object" && !Array.isArray(x);

/**
 * Put text into a shape.
 * @param shape - ids, numbers and order
 * @param text - the matching text tree
 * @returns the shape with its text filled in
 */
export const fill = (shape: unknown, text: unknown): unknown => {
  if (text === undefined) return shape;
  if (shape === undefined) return text;
  if (Array.isArray(shape)) {
    if (shape.every((x) => isObj(x) && "id" in x)) {
      const by = isObj(text) ? text : {};
      return shape.map((x) => fill(x, by[(x as { id: string }).id]));
    }
    const list = Array.isArray(text) ? text : [];
    return shape.map((x, i) => fill(x, list[i]));
  }
  if (isObj(shape) && isObj(text)) {
    const out: Record<string, unknown> = { ...shape };
    for (const [k, v] of Object.entries(text)) out[k] = fill(out[k], v);
    return out;
  }
  return shape;
};

/**
 * Lay a translation over the English text, key by key, list item by list item.
 * @param base - the English tree
 * @param over - the translated tree, possibly partial
 * @returns the merged tree
 */
export const overlay = <T>(base: T, over: unknown): T => {
  if (Array.isArray(base) && Array.isArray(over))
    return base.map((b, i) => (i < over.length ? overlay(b, over[i]) : b)) as T;
  if (isObj(base) && isObj(over)) {
    const out: Record<string, unknown> = { ...base };
    for (const [k, v] of Object.entries(over)) out[k] = k in base ? overlay(base[k], v) : v;
    return out as T;
  }
  return (typeof over === typeof base ? over : base) as T;
};

/**
 * Build a complete brief: add the pools to the shape, then the text of both.
 * @param shape - the brief's shape
 * @param text - the brief's own text
 * @param pool - the shared pool's text
 * @returns the brief
 */
export const fillBrief = (shape: BriefShape, text: TextTree, pool: PoolText): Brief =>
  fill(
    define(shape),
    overlay(
      { traps: pool.traps, rubric: pool.rubric, explain: pool.explain, decisions: pool.decisions },
      text,
    ),
  ) as Brief;
