/**
 * @file tests/unit/lib/lang/words.test.ts
 * @desc Matching the grading word lists from lexicon/*.json.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { expect, test } from "vitest";
import { wordsFor } from "@/lib/lang";

const en = wordsFor("en");

test("phrases match across line breaks and case; i.e. is not the pronoun I", () => {
  expect(en.filler("Successfully shipped it In order\nto win")).toEqual([
    "successfully",
    "in order to",
  ]);
  expect(en.firstPerson("I built my tool, i.e. a CLI")).toBe(2);
});

test("a weak opener returns the text it matched, as written", () => {
  expect(en.weakOpener("Responsible for the API")).toBe("Responsible for");
  expect(en.weakOpener("Built the API")).toBeUndefined();
});
