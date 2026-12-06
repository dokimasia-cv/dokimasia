/**
 * @file tests/unit/lib/certs/certs.test.ts
 * @desc Certification lookup, expiry dates and the certs a resume lists.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { describe, expect, test } from "vitest";
import { CERT, CERTS, expiresAt, findCerts, resumeCerts } from "@/lib/certs";
import DATA from "@/lib/certs/data.json";
import { EQUIVALENT, REQUIRED } from "@/lib/certs/signal";
import type { Resume } from "@/lib/resume/types";

describe("findCerts", () => {
  test("common spellings", () => {
    expect(findCerts("AWS Certified Solutions Architect - Associate")).toContain(
      "aws-solutions-architect-associate",
    );
    expect(findCerts("passed SAA-C03 last year")).toContain("aws-solutions-architect-associate");
    expect(findCerts("CompTIA Security+ (SY0-701)")).toContain("comptia-security-plus");
    expect(findCerts("Security+ required")).toContain("comptia-security-plus");
    expect(findCerts("must hold an active CCNA")).toContain("ccna");
    expect(findCerts("Licensed RN in good standing")).toContain("nclex-rn");
    expect(findCerts("CompTIA A+ certified")).toContain("comptia-a-plus");
  });
  test("look-alikes don't match", () => {
    expect(findCerts("Built services on AWS")).toEqual([]);
    expect(findCerts("CCNAX lab tool")).not.toContain("ccna");
    expect(findCerts("rn and pe classes, cpa-style ledger")).toEqual([]);
    expect(findCerts("the CIA triad of security")).not.toContain("cia");
    expect(findCerts("Network++ fan")).not.toContain("comptia-network-plus");
  });
  test("every name and alias belongs to one cert", () => {
    const owner = new Map<string, string>();
    for (const c of DATA)
      for (const t of [c.name, ...c.aliases]) {
        const k = t.toLowerCase();
        if (owner.has(k) && owner.get(k) !== c.id)
          throw new Error(`${t}: ${owner.get(k)} and ${c.id}`);
        owner.set(k, c.id);
      }
  });
  test("each cert finds itself by name", () => {
    const misses = CERTS.filter((c) => !findCerts(c.name).includes(c.id)).map((c) => c.id);
    expect(misses).toEqual([]);
  });
});

describe("resumeCerts", () => {
  test("section first, then prose, no repeats", () => {
    const r: Resume = {
      basics: { summary: "Security+ holder moving into cloud; studying for CKA." },
      certificates: [{ name: "CompTIA Security+", issuer: "CompTIA", date: "2024-05" }],
    };
    expect(resumeCerts(r)).toEqual([
      { id: "comptia-security-plus", from: "section", index: 0 },
      { id: "cka", from: "prose" },
    ]);
  });
});

describe("expiresAt", () => {
  test("adds renewal years", () => {
    expect(expiresAt("2023-04-15", 3)).toBe("2026-04");
    expect(expiresAt("2023-04", 3)).toBe("2026-04");
  });
  test("year only counts to its end", () => expect(expiresAt("2023", 2)).toBe("2025-12"));
  test("never expires or unreadable date", () => {
    expect(expiresAt("2023-04", undefined)).toBeUndefined();
    expect(expiresAt("spring 2023", 3)).toBeUndefined();
  });
});

describe("cert data", () => {
  test("required certs carry a source and every referenced id exists", () => {
    for (const c of CERTS.filter((c) => c.signal === "required"))
      expect(c.required?.source).toMatch(/^https:/);
    const ids = [...Object.keys(REQUIRED), ...Object.entries(EQUIVALENT).flat(2)];
    expect(ids.filter((id) => !CERT.has(id))).toEqual([]);
  });
});
