/**
 * @file tests/unit/lib/grade/checks/dates.test.ts
 * @desc Date checks: formats, ranges, gaps and dates in the future.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { describe, expect, test } from "vitest";
import { find, job, resume } from "./helpers";

describe("dates", () => {
  test("unreadable date is flagged with its path and a fix", () => {
    const f = find(resume({ work: [job([], { startDate: "Jan 2022" })] }), "date-format");
    expect(f?.paths).toEqual(["work[0].startDate"]);
    expect(f?.fix).toBe("normalise-dates");
    expect(find(resume({ work: [job([])] }), "date-format")).toBeUndefined();
  });
  test("end before start", () => {
    expect(
      find(resume({ work: [job([], { startDate: "2024-05", endDate: "2023-01" })] }), "date-order")
        ?.path,
    ).toBe("work[0].endDate");
    expect(
      find(resume({ work: [job([], { startDate: "2023", endDate: "2023" })] }), "date-order"),
    ).toBeUndefined();
  });
  test("future start, unless marked incoming", () => {
    expect(
      find(
        resume({ work: [job([], { startDate: "2027-06", endDate: undefined })] }),
        "date-future",
      ),
    ).toBeDefined();
    expect(
      find(
        resume({
          work: [
            job([], { position: "Incoming Engineer", startDate: "2027-06", endDate: undefined }),
          ],
        }),
        "date-future",
      ),
    ).toBeUndefined();
    expect(
      find(
        resume({ work: [job([], { startDate: "2026-05", endDate: undefined })] }),
        "date-future",
      ),
    ).toBeUndefined();
  });
  test("order: oldest first is flagged, sorted by end or by start is not", () => {
    const old = job([], { name: "Old", startDate: "2018-01", endDate: "2020-01" });
    const mid = job([], { name: "Mid", startDate: "2020-02", endDate: "2023-01" });
    const now = job([], { name: "Now", startDate: "2019-06", endDate: undefined });
    expect(find(resume({ work: [old, mid] }), "chronology")?.fix).toBe("sort-chronological");
    expect(find(resume({ work: [mid, old] }), "chronology")).toBeUndefined();
    // A long-running current role may sit first (by end) or between the others (by start).
    expect(find(resume({ work: [now, mid, old] }), "chronology")).toBeUndefined();
    expect(find(resume({ work: [mid, now, old] }), "chronology")).toBeUndefined();
  });
  test("overlap flags two main roles, not a side role", () => {
    const a = job([], { name: "A", startDate: "2020-01", endDate: "2022-01" });
    expect(
      find(
        resume({ work: [job([], { name: "B", startDate: "2021-01", endDate: "2023-01" }), a] }),
        "overlap",
      )?.delta,
    ).toBe(0);
    expect(
      find(
        resume({
          work: [
            job([], {
              name: "B",
              position: "Freelance Developer",
              startDate: "2021-01",
              endDate: "2023-01",
            }),
            a,
          ],
        }),
        "overlap",
      ),
    ).toBeUndefined();
  });
  test("three open-ended roles", () => {
    const open = (name: string) => job([], { name, endDate: undefined });
    expect(
      find(resume({ work: [open("A"), open("B"), open("C")] }), "multi-present"),
    ).toBeDefined();
    expect(find(resume({ work: [open("A"), open("B")] }), "multi-present")).toBeUndefined();
  });
  test("a gap covered by a degree is not a gap", () => {
    const work = [
      job([], { name: "B", startDate: "2023-01", endDate: "2024-01" }),
      job([], { name: "A", startDate: "2018-01", endDate: "2020-01" }),
    ];
    expect(find(resume({ work }), "gap")).toBeDefined();
    expect(
      find(
        resume({
          work,
          education: [
            { institution: "State University", startDate: "2020-02", endDate: "2022-12" },
          ],
        }),
        "gap",
      ),
    ).toBeUndefined();
  });
  test("impossible years", () => {
    expect(find(resume({ work: [job([], { startDate: "1902-01" })] }), "timeline")).toBeDefined();
    expect(
      find(
        resume({
          education: [
            { institution: "X University", studyType: "BSc", startDate: "2005", endDate: "2019" },
          ],
        }),
        "timeline",
      ),
    ).toBeDefined();
    expect(
      find(
        resume({
          education: [
            { institution: "X University", studyType: "PhD", startDate: "2010", endDate: "2019" },
          ],
        }),
        "timeline",
      ),
    ).toBeUndefined();
  });
});
