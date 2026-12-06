/**
 * @file tests/unit/lib/jobs/company.test.ts
 * @desc Company lookup and picking the latest dated employee count.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { expect, test } from "vitest";
import { type Company, findCompany } from "@/lib/jobs/company";
import { latestCount, toCompany } from "@/lib/jobs/company-build";

test("the latest dated employee count wins over older and undated ones", () => {
  const row = { c: "x", label: "Acme" };
  expect(
    latestCount([
      { ...row, emp: "47756", empAt: "2019-12-31" },
      { ...row, emp: "53861", empAt: "2023-12-31" },
      { ...row, emp: "1" },
    ]),
  ).toEqual({ employees: 53861, employeesAsOf: "2023" });
  expect(latestCount([{ ...row, emp: "9" }])).toEqual({ employees: 9, employeesAsOf: undefined });
});

test("a company finds its stack and is found by alias, ignoring Inc. and case", () => {
  const stacks = {
    "Meta Inc.": {
      posts: 4,
      skills: [
        { name: "Meta", posts: 4 },
        { name: "React", posts: 3 },
      ],
    },
  };
  const c = toCompany("Q380", [{ c: "Q380", label: "Meta Platforms" }], {
    name: "Meta",
    aliases: ["Facebook"],
    sp500: true,
    stacks,
    fetchedAt: "2026-12-02",
  });
  expect(c.technologies.map((t) => t.name)).toEqual(["React"]);
  expect(c.stage).toBe("public");
  const all: Company[] = [c];
  expect(findCompany(all, "facebook")?.name).toBe("Meta");
  expect(findCompany(all, "Meta Platforms, Inc.")?.name).toBe("Meta");
  expect(findCompany(all, "Metabase")).toBeUndefined();
  expect(findCompany(all, "")).toBeUndefined();
});
