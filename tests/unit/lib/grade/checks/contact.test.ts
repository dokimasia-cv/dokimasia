/**
 * @file tests/unit/lib/grade/checks/contact.test.ts
 * @desc Contact checks: email, phone, links, location and personal data a resume should leave out.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { describe, expect, test } from "vitest";
import { grade } from "@/lib/grade";
import type { GradeOptions } from "@/lib/grade/types";
import type { Resume } from "@/lib/resume/types";
import { find, job, resume, US } from "./helpers";

describe("contact", () => {
  const withBasics = (basics: Resume["basics"]) =>
    resume({ basics: { name: "Jane", email: "jane@gmail.com", ...basics } });
  test("email syntax", () => {
    expect(find(withBasics({ email: "jane@gmail" }), "email-syntax")?.path).toBe("basics.email");
    expect(
      find(withBasics({ email: "jane.doe+jobs@mail.example.co.uk" }), "email-syntax"),
    ).toBeUndefined();
  });
  test("school email costs points only after graduating", () => {
    const edu = [{ institution: "State University", startDate: "2012", endDate: "2016" }];
    expect(
      find(
        resume({
          basics: { email: "jane@state.edu" },
          education: edu,
          work: [job([], { startDate: "2016-06" })],
        }),
        "email-school",
      )?.delta,
    ).toBeLessThan(0);
    expect(
      find(
        resume({
          basics: { email: "jane@state.edu" },
          education: [{ institution: "State University", startDate: "2024", endDate: "2028" }],
        }),
        "email-school",
      )?.delta,
    ).toBe(0);
  });
  test("phone: too few digits, letters, and US length", () => {
    expect(find(withBasics({ phone: "555-0100" }), "phone-format")).toBeDefined();
    expect(find(withBasics({ phone: "(555) 010-0199" }), "phone-format")).toBeUndefined();
    expect(find(withBasics({ phone: "+44 20 7946 0958" }), "phone-format")).toBeUndefined();
    expect(find(withBasics({ phone: "call me maybe 12345678" }), "phone-format")).toBeDefined();
    expect(
      find(withBasics({ phone: "020 7946 0958" }), "phone-format", { ...US, region: "uk" }),
    ).toBeUndefined();
  });
  test("malformed, insecure and duplicate links", () => {
    expect(find(withBasics({ url: "janedoe dot com" }), "url-malformed")?.path).toBe("basics.url");
    expect(find(withBasics({ url: "janedoe.dev/work?x=1" }), "url-malformed")).toBeUndefined();
    expect(find(withBasics({ url: "http://janedoe.dev" }), "url-http")?.fix).toBe("tidy-urls");
    const dupe = withBasics({
      url: "https://janedoe.dev",
      profiles: [{ network: "Site", url: "janedoe.dev/" }],
    });
    expect(find(dupe, "duplicate-link")?.path).toBe("basics.profiles[0].url");
  });
  test("profile link shapes", () => {
    const linkedin = (url: string) => withBasics({ profiles: [{ network: "LinkedIn", url }] });
    expect(find(linkedin("https://linkedin.com/in/janedoe"), "profile-shape")).toBeUndefined();
    expect(
      find(linkedin("https://www.linkedin.com/profile/view?id=123"), "profile-shape"),
    ).toBeDefined();
    expect(
      find(linkedin("https://linkedin.com/in/jane-doe-1a2b3c4d5"), "linkedin-default"),
    ).toBeDefined();
    expect(
      find(
        withBasics({ profiles: [{ network: "GitHub", url: "https://github.com/" }] }),
        "profile-shape",
      ),
    ).toBeDefined();
  });
  test("street address costs points where personal data hurts, and is a note elsewhere", () => {
    const r = withBasics({ location: { address: "12 Elm Street, Springfield" } });
    expect(find(r, "street-address")?.delta).toBeLessThan(0);
    expect(find(r, "street-address", { ...US, region: "dach" })?.delta).toBe(0);
    expect(
      find(withBasics({ location: { address: "Springfield, IL" } }), "street-address"),
    ).toBeUndefined();
  });
});

describe("contact details", () => {
  const ids = (basics: Partial<Resume["basics"]>) =>
    grade(
      resume({ basics: { name: "Jo", email: "jo@gmail.com", ...basics } }),
      US,
    ).professionalism.findings.map((f) => f.id);
  test("placeholder link is flagged once, not also as malformed", () => {
    const got = ids({ url: "https://yourname.dev" });
    expect(got).toContain("placeholder-link");
    expect(got).not.toContain("url-malformed");
    expect(ids({ url: "https://jo.dev" })).not.toContain("placeholder-link");
  });
  test("legacy provider vs free provider vs own domain", () => {
    expect(ids({ email: "jo@hotmail.com" })).toContain("email-legacy");
    expect(ids({})).not.toContain("email-legacy");
    expect(ids({})).not.toContain("email-own-domain");
    expect(ids({ email: "jo@jo.dev" })).toContain("email-own-domain");
  });
  test("missing email and phone presence", () => {
    expect(ids({ email: undefined })).toContain("email-missing");
    expect(ids({ phone: "+1 555 010 0199" })).toContain("phone");
    expect(ids({})).not.toContain("phone");
  });
});

describe("personal data", () => {
  const pro = (r: Resume, region: GradeOptions["region"] = "us") =>
    grade(r, { ...US, region }).professionalism.findings.find((f) => f.id === "personal-data");
  const dob = resume({ basics: { name: "Jo", summary: "Date of birth: 1 May 1990." } });
  test("costs points where it hurts, not in DACH", () => {
    expect(pro(dob)?.evidence).toBe("Date of birth");
    expect(pro(dob, "dach")).toBeUndefined();
  });
  test("'married' as a status fires, as a verb in prose does not", () => {
    expect(pro(resume({ basics: { name: "Jo", summary: "Status: Married" } }))).toBeDefined();
    expect(
      pro(resume({ work: [job(["Married two data sources into one nightly ETL job"])] })),
    ).toBeUndefined();
  });
});
