/**
 * @file tests/unit/lib/behavioral/behavioral.test.ts
 * @desc Behavioral answer checks, story splitting and theme detection.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { describe, expect, test } from "vitest";
import { checkAnswer } from "@/lib/behavioral/check";
import { type Level, QUESTIONS, THEMES, type ThemeId } from "@/lib/behavioral/questions";
import { splitBullet, storyIdeas, themesOf } from "@/lib/behavioral/stories";

/**
 * Append a run of filler words to a sentence so an answer reaches a target length.
 * @param s - opening text
 * @param words - how many filler words to add
 * @returns the padded answer
 */
const pad = (s: string, words: number) =>
  `${s} ${Array.from({ length: words }, () => "then").join(" ")}`;
/**
 * Check an answer and list the ids of the findings it raises.
 * @param text - the answer to check
 * @param theme - theme the question belongs to
 * @param level - seniority level the answer is checked at
 * @returns finding ids
 */
const ids = (text: string, theme: ThemeId = "impact", level: Level = "mid") =>
  checkAnswer(text, { theme, level }).findings.map((f) => f.id);

describe("answer checks", () => {
  const good =
    "Our checkout service timed out every Friday. I was on call, so the fix was mine. I read the traces, found an unbounded query, and I added an index and a cache. " +
    "I wrote a postmortem and walked the team through it. ";
  const ending =
    " In the end p99 latency fell from 4 seconds to 300 ms and the Friday pages stopped. I learned to check query plans before shipping, and since then I do it in every review.";

  test("a solid answer scores well", () => {
    const r = checkAnswer(pad(good, 230) + ending, { theme: "failure", level: "mid" });
    expect(r.findings.map((f) => f.id).sort()).toEqual(["learning", "length", "result", "self"]);
    expect(r.score).toBeGreaterThan(70);
  });

  test("we, no result, hypothetical, too short", () => {
    const r = ids(
      "We would usually fix it. In general we try to talk it out, I would say we just align as a team and we move on together.",
    );
    expect(r).toEqual(expect.arrayContaining(["short", "we", "no-result", "hypothetical"]));
  });

  test("failure questions need the learning; others do not", () => {
    expect(ids(pad(good, 250), "failure")).toContain("no-learning");
    expect(ids(pad(good, 250), "impact")).not.toContain("no-learning");
  });

  test("scope by level", () => {
    const solo = pad("I fixed a slow query in my service and it got 2x faster.", 250);
    expect(ids(solo, "impact", "senior")).toContain("scope");
    expect(
      checkAnswer(solo, { theme: "impact", level: "senior" }).findings.find(
        (f) => f.id === "scope",
      )!.delta,
    ).toBeLessThan(0);
    expect(
      checkAnswer(`${solo} It unblocked the team of 6 engineers.`, {
        theme: "impact",
        level: "senior",
      }).findings.find((f) => f.id === "scope")!.delta,
    ).toBeGreaterThan(0);
    expect(
      checkAnswer(`${solo} It unblocked the team of 6 engineers.`, {
        theme: "impact",
        level: "staff",
      }).findings.find((f) => f.id === "scope")!.delta,
    ).toBeLessThan(0);
  });

  test("judgment calls carry no points", () => {
    const r = checkAnswer(pad("I think maybe it was kind of their fault, I guess, probably.", 60), {
      theme: "conflict",
      level: "mid",
    });
    expect(
      r.findings.filter((f) => f.id === "hedging" || f.id === "blame").map((f) => f.delta),
    ).toEqual([0, 0]);
  });
});

describe("questions and story ideas", () => {
  test("every question has a theme, unique id", () => {
    const themes = new Set(THEMES.map((t) => t.id));
    expect(QUESTIONS.every((q) => themes.has(q.theme) && q.levels.length)).toBe(true);
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length);
  });

  test("resume bullets become story ideas, numbers first", () => {
    expect(themesOf("Led the migration of 40 services and mentored 2 interns")).toEqual(
      expect.arrayContaining(["ownership", "influence", "feedback"]),
    );
    const ideas = storyIdeas({
      basics: {},
      work: [
        {
          name: "Example Pay",
          position: "Engineer",
          highlights: [
            "Wrote docs",
            "Cut deploy time by 60% by automating the release",
            "Fixed a bug in the login page",
          ],
        },
      ],
    });
    expect(ideas.map((i) => i.bullet)).toEqual([
      "Cut deploy time by 60% by automating the release",
      "Fixed a bug in the login page",
    ]);
    expect(ideas[0].title).toBe("Engineer at Example Pay");
  });
});

test("a bullet splits into what was done and what came of it", () => {
  expect(splitBullet("Cut deploy time from 40 to 8 minutes by moving CI to a build cache")).toEqual(
    { action: "moving CI to a build cache", result: "Cut deploy time from 40 to 8 minutes" },
  );
  expect(splitBullet("Rewrote the billing job, saving $40k a year")).toEqual({
    action: "Rewrote the billing job",
    result: "saving $40k a year",
  });
  expect(splitBullet("Owned the payments service")).toEqual({
    action: "",
    result: "Owned the payments service",
  });
});
