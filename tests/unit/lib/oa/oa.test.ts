/**
 * @file tests/unit/lib/oa/oa.test.ts
 * @desc Online assessment practice: briefs, custom briefs, scoring, scope and the decision log.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { describe, expect, test } from "vitest";
import { english } from "@/i18n/english";
import { msg } from "@/i18n/msg";
import { newAttempt } from "@/lib/oa/attempt";
import { loadBriefs } from "@/lib/oa/briefs";
import { buildCustomBrief, detectMinutes, detectTopics } from "@/lib/oa/custom";
import { poolText } from "@/lib/oa/load";
import { decisionLog } from "@/lib/oa/markdown";
import { budgetHours, canReveal, gaps, readiness, scopeDiff, scopeTotals } from "@/lib/oa/score";
import {
  coarseLabel,
  currentPhase,
  defaultPhases,
  elapsedMs,
  formatClock,
  idleTimer,
  pause,
  phaseSpans,
  remainingMs,
  start,
} from "@/lib/oa/timer";
import type { RubricItem, ScopeItem } from "@/lib/oa/types";

const BRIEFS = await loadBriefs("en");
const POOL = await poolText("en");

describe("detectTopics", () => {
  test("picks topics from keywords", () => {
    const text =
      "Build a dashboard where users log in, filter and sort a table of invoices, and pay with Stripe. Deploy it to a public URL.";
    expect(detectTopics(text)).toEqual(["auth", "payments", "lists", "deployment"]);
  });
  test("finds search, forms, database and external API", () => {
    expect(detectTopics("Add autocomplete over a Postgres table.")).toEqual(["search", "database"]);
    expect(
      detectTopics(
        "A multi-step form with validation that calls a third-party weather service using an API key.",
      ),
    ).toEqual(["external-api", "forms"]);
  });
  test("does not match inside other words", () => {
    expect(
      detectTopics("Write a function that authors a research summary and returns the checklist."),
    ).toEqual([]);
    expect(detectTopics("Print the shortest path between two nodes.")).toEqual([]);
  });
  test("custom brief gets base decisions plus one per topic", () => {
    const plain = buildCustomBrief(
      { title: "", text: "Reverse a linked structure.", minutes: 60 },
      [],
      POOL,
    );
    const rich = buildCustomBrief(
      {
        title: "",
        text: "Users sign in and search products.",
        minutes: 60,
      },
      [],
      POOL,
    );
    expect(rich.decisions.length).toBe(plain.decisions.length + 2);
    expect(rich.decisions.map((d) => d.id)).toContain("t-auth");
  });
});

describe("detectMinutes", () => {
  test("reads common limits", () => {
    expect(detectMinutes("You have 3 hours to finish.")).toBe(180);
    expect(detectMinutes("Spend no more than 90 minutes")).toBe(90);
    expect(detectMinutes("Submit within 5 days")).toBe(7200);
    expect(detectMinutes("a 48h window")).toBe(2880);
    expect(detectMinutes("due in 1 week")).toBe(10080);
    expect(detectMinutes("no limit given")).toBeUndefined();
  });
});

describe("score", () => {
  const rubric: RubricItem[] = [
    { id: "a", group: "tests", text: "", weight: 6 },
    { id: "b", group: "security", text: "", weight: 3 },
    { id: "c", group: "correctness", text: "", weight: 1 },
  ];
  test("readiness is the ticked share of weight", () => {
    expect(readiness(rubric, {})).toBe(0);
    expect(readiness(rubric, { a: true })).toBe(60);
    expect(readiness(rubric, { a: true, b: true, c: true })).toBe(100);
    expect(readiness([], {})).toBe(0);
  });
  test("gaps are unticked, heaviest first", () => {
    expect(gaps(rubric, { b: true }).map((r) => r.id)).toEqual(["a", "c"]);
  });

  const items: ScopeItem[] = [
    { id: "x", feature: "", hours: 1.5, tier: "must", why: "" },
    { id: "y", feature: "", hours: 1, tier: "cut", why: "" },
    { id: "z", feature: "", hours: 0.5, tier: "should", why: "" },
  ];
  test("scope totals track the budget", () => {
    const t = scopeTotals(
      items,
      { x: { tier: "must", why: "" }, y: { tier: "must", why: "" } },
      120,
    );
    expect(t).toMatchObject({ must: 2.5, should: 0, cut: 0, unsorted: 0.5, budget: 2, over: 0.5 });
  });
  test("multi-day budget counts focused hours, not wall time", () => {
    expect(budgetHours(120)).toBe(2);
    expect(budgetHours(7 * 1440)).toBe(42);
  });
  test("scope diff lists disagreements by effort", () => {
    const d = scopeDiff(items, {
      x: { tier: "should", why: "" },
      y: { tier: "must", why: "" },
      z: { tier: "should", why: "" },
    });
    expect(d.map((r) => [r.item.id, r.yours, r.ours])).toEqual([
      ["x", "should", "must"],
      ["y", "must", "cut"],
    ]);
  });
  test("reveal needs a pick and a real justification", () => {
    expect(canReveal(undefined, "x".repeat(100))).toBe(false);
    expect(canReveal("a", "too short")).toBe(false);
    expect(canReveal("a", " ".repeat(200))).toBe(false);
    expect(canReveal("a", "x".repeat(80))).toBe(true);
  });
});

describe("timer", () => {
  test("pause and resume keep elapsed time", () => {
    let t = start(idleTimer(), 1_000);
    expect(elapsedMs(t, 61_000)).toBe(60_000);
    t = pause(t, 61_000);
    expect(elapsedMs(t, 999_000)).toBe(60_000);
    t = start(t, 100_000);
    expect(elapsedMs(t, 130_000)).toBe(90_000);
    expect(remainingMs(t, 2, 130_000)).toBe(30_000);
    expect(start(t, 500_000)).toBe(t);
  });
  test("clock formatting", () => {
    expect(formatClock(3_909_000)).toBe("1:05:09");
    expect(formatClock(-130_000)).toBe("-0:02:10");
    expect(formatClock(3 * 86_400_000 + 4 * 3_600_000)).toBe("3d 04h");
  });
  test("live label only changes at coarse steps", () => {
    expect(coarseLabel(44 * 60_000)).toEqual(coarseLabel(31 * 60_000));
    expect(english(coarseLabel(44 * 60_000))).toBe("45 minutes left");
    expect(english(coarseLabel(4 * 60_000))).toBe("5 minutes left");
    expect(english(coarseLabel(0))).toBe("time is up");
    expect(english(coarseLabel(5 * 86_400_000 + 1))).toBe("6 days left");
  });
  test("phases fill the limit by share", () => {
    const spans = phaseSpans(
      [
        { id: "a", name: "", share: 1 },
        { id: "b", name: "", share: 3 },
      ],
      120,
    );
    expect(spans.map((s) => [s.startMin, s.endMin])).toEqual([
      [0, 30],
      [30, 120],
    ]);
    expect(currentPhase(spans, 29)).toBe(0);
    expect(currentPhase(spans, 30)).toBe(1);
    expect(currentPhase(spans, 500)).toBe(1);
    expect(phaseSpans(defaultPhases(120, english), 120).at(-1)!.endMin).toBeCloseTo(120);
  });
});

describe("briefs", () => {
  const strings = (v: unknown): string[] =>
    typeof v === "string"
      ? [v]
      : Array.isArray(v)
        ? v.flatMap(strings)
        : v && typeof v === "object"
          ? Object.values(v).flatMap(strings)
          : [];

  test("ids are unique within each brief and across briefs", () => {
    expect(new Set(BRIEFS.map((b) => b.id)).size).toBe(BRIEFS.length);
    for (const b of BRIEFS) {
      for (const list of [b.ambiguities, b.scope, b.decisions, b.traps, b.rubric, b.explain]) {
        const ids = list.map((x) => x.id);
        expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
      }
      for (const d of b.decisions)
        expect(new Set(d.options.map((o) => o.id)).size).toBe(d.options.length);
    }
  });
  test("our own must list fits the budget", () => {
    for (const b of BRIEFS) {
      const must = b.scope.filter((s) => s.tier === "must").reduce((s, x) => s + x.hours, 0);
      expect({ id: b.id, fits: must <= budgetHours(b.timeLimit) }).toEqual({
        id: b.id,
        fits: true,
      });
      expect(b.scope.some((s) => s.tier === "cut")).toBe(true);
    }
  });
  test("copy has no em dashes", () => {
    for (const b of BRIEFS) expect(strings(b).filter((s) => /[—–]/.test(s))).toEqual([]);
    expect(
      strings(
        buildCustomBrief(
          {
            title: "",
            text: "auth pay search api form list database deploy",
            minutes: 60,
          },
          [],
          POOL,
        ),
      ).filter((s) => /[—–]/.test(s)),
    ).toEqual([]);
  });
});

describe("decisionLog", () => {
  test("carries assumptions, scope reasons, decisions and gaps", () => {
    const brief = BRIEFS[0];
    const d = brief.decisions[0];
    const a = newAttempt(brief.id, brief.timeLimit, english, undefined, Date.UTC(2026, 0, 2));
    a.assumptions = "- sellers are seeded";
    a.assumptionsRevealed = true;
    a.scope[brief.scope[0].id] = { tier: "cut", why: "no time for it" };
    a.decisions[d.id] = {
      pick: d.options[0].id,
      why: "because it fits a week",
      revealed: true,
      followUp: "the others still render",
    };
    a.rubric[brief.rubric[0].id] = true;
    const md = decisionLog(brief, a, (k, v) => english(msg(`oa.log.${k}`, v)));
    expect(md).toContain("2026-01-02");
    expect(md).toContain("- sellers are seeded");
    expect(md).toContain(`- ${brief.scope[0].feature} (${brief.scope[0].hours} h): no time for it`);
    expect(md).toContain(`**Chosen:** ${d.options[0].label}`);
    expect(md).toContain("> the others still render");
    expect(md).toContain(`- [ ] ${brief.rubric[1].text}`);
    expect(md).not.toContain(`- [ ] ${brief.rubric[0].text}`);
    expect(md).toContain("_not decided_");
    expect(md).not.toMatch(/\n{3,}/);
  });
});
