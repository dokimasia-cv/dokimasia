import { expect, test } from "bun:test";
import type { Resume } from "../resume/types";
import { sectionOrder } from "../resume/validate";
import { fontFamily } from "./from-pdf";
import { parseTemplate, PRESETS, presetsFor, templateHash, templateMeta, templateOf } from "./template";

test("every preset passes its own validation", () => {
  for (const t of Object.values(PRESETS)) expect(parseTemplate(t)).toEqual(t);
});

test("the hash ignores key order and changes with any field", async () => {
  const t = PRESETS.classic;
  const shuffled = Object.fromEntries(Object.entries(t).reverse());
  expect(await templateHash(shuffled as typeof t)).toBe(await templateHash(t));
  expect(await templateHash({ ...t, accent: "#000000" })).not.toBe(await templateHash(t));
});

test("parseTemplate refuses bad values", () => {
  const t = PRESETS.classic;
  for (const bad of [
    { ...t, accent: "red" },
    { ...t, font: { ...t.font, body: "comic-sans" } },
    { ...t, font: { ...t.font, size: 40 } },
    { ...t, page: { ...t.page, x: -5 } },
    { ...t, order: ["work", "work"] },
    { ...t, order: ["__proto__"] },
    { ...t, id: "<script>" },
  ])
    expect(parseTemplate(bad)).toBeNull();
});

test("resumes and CVs never share a template", () => {
  const resumeIds = presetsFor("resume").map((t) => t.id);
  const cvIds = presetsFor("cv").map((t) => t.id);
  expect(resumeIds.filter((id) => cvIds.includes(id))).toEqual([]);
  const cv = { basics: {}, meta: { dokimasia: { docType: "cv", template: { id: "modern", hash: "x" } } } } as Resume;
  expect(templateOf(cv).for).toBe("cv");
  const resume = { basics: {}, meta: { dokimasia: { template: { id: "academic", hash: "x" } } } } as Resume;
  expect(templateOf(resume).id).toBe("classic");
});

test("a custom spec is used when valid and a bad one falls back", async () => {
  const mine = { ...PRESETS.serif, id: "mine", name: "Mine", accent: "#ff0000" };
  const ref = await templateMeta(mine);
  expect(ref.id).toBe("custom");
  expect(templateOf({ basics: {}, meta: { dokimasia: { template: ref } } } as Resume).accent).toBe("#ff0000");
  expect(templateOf({ basics: {}, meta: { dokimasia: { template: { id: "custom", hash: "x", spec: { ...mine, accent: "nope" } } } } } as Resume).id).toBe("classic");
});

test("the academic CV leads with education unless the person set an order", () => {
  const cv = { basics: {}, meta: { dokimasia: { docType: "cv", template: { id: "academic", hash: "x" } } } } as Resume;
  expect(sectionOrder(cv)[0]).toBe("education");
  cv.meta!.dokimasia!.sectionOrder = ["work"];
  expect(sectionOrder(cv)[0]).toBe("work");
});

test("upload fonts map to the nearest standard family", () => {
  expect(fontFamily("UJPAAF+CMBX12")).toBe("times");
  expect(fontFamily("XCharter-Roman")).toBe("times");
  expect(fontFamily("ABCDEF+Calibri")).toBe("helvetica");
  expect(fontFamily("Courier-Bold")).toBe("courier");
  expect(fontFamily("CMSY10")).toBe("helvetica");
});
