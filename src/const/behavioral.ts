/**
 * @file src/const/behavioral.ts
 * @desc What the behavioral answer check looks at, by id. Names and text are under "checks" in
 *       messages/<locale>/behavioral.json.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

/** What the answer check looks at, one row per check. */
export const BEHAVIORAL_CHECKS = ["length", "self", "result", "real", "learning", "scope"] as const;
