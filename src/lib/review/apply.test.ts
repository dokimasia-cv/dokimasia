import { expect, test } from "bun:test";
import { applyRewrite } from "./apply";

test("applyRewrite swaps matching text in highlights, engagements and projects", () => {
  const r = {
    basics: {},
    work: [{ name: "A", highlights: ["Worked on the  backend."], engagements: [{ name: "B", summary: "Worked on the backend." }] }],
    projects: [{ name: "P", description: "Other." }],
  };
  const { resume, hits } = applyRewrite(r, "Worked on the backend.", "Built the backend.");
  expect(hits).toBe(2);
  expect(resume.work?.[0].highlights).toEqual(["Built the backend."]);
  expect(resume.work?.[0].engagements?.[0].summary).toBe("Built the backend.");
  expect(resume.projects?.[0].description).toBe("Other.");
});
