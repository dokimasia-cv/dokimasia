import { expect, test } from "bun:test";
import type { JobListing } from "./types";
import { bestFits } from "./best-fits";

const job = (id: string, required: string[]): JobListing => ({ id, company: "Acme", title: "Engineer", source: "greenhouse", req: { required, preferred: [] } });

test("ranks listings (skipping ones that name under two skills) by match and names the missing required skills", () => {
  const resume = { basics: { name: "Jane" }, work: [{ name: "Co", position: "Engineer", startDate: "2020-01", highlights: ["Built services in Go and PostgreSQL"] }] };
  const fits = bestFits(resume, { region: "us", docType: "resume" }, [job("java", ["Java", "Spring"]), job("go", ["Go", "PostgreSQL"]), job("half", ["Go", "Rust"]), job("vague", ["Go"])]);
  expect(fits.map((f) => f.listing.id)).toEqual(["go", "half", "java"]);
  expect(fits[0].missing).toEqual([]);
  expect(fits[1].missing).toEqual(["Rust"]);
});
