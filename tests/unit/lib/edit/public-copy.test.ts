/**
 * @file tests/unit/lib/edit/public-copy.test.ts
 * @desc The public copy of a resume drops the phone and street address and keeps the rest.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { expect, test } from "vitest";
import { publicCopy } from "@/lib/edit/public-copy";

test("drops the phone and a street address, keeps the rest", () => {
  const r = publicCopy({
    basics: {
      name: "Ada",
      email: "a@b.dev",
      phone: "555 0100",
      location: { address: "12 Elm Street", city: "Berlin", countryCode: "DE" },
    },
  });
  expect(r.basics).toEqual({
    name: "Ada",
    email: "a@b.dev",
    location: { city: "Berlin", countryCode: "DE" },
  });
});

test("an address that is only a city stays", () => {
  expect(
    publicCopy({ basics: { location: { address: "Berlin, Germany" } } }).basics.location,
  ).toEqual({ address: "Berlin, Germany" });
});
