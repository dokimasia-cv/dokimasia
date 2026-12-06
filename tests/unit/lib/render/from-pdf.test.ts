import { expect, test } from "vitest";
import { fontFamily } from "@/lib/render/from-pdf";

test("upload fonts map to the nearest standard family", () => {
  expect(fontFamily("UJPAAF+CMBX12")).toBe("times");
  expect(fontFamily("XCharter-Roman")).toBe("times");
  expect(fontFamily("ABCDEF+Calibri")).toBe("helvetica");
  expect(fontFamily("Courier-Bold")).toBe("courier");
  expect(fontFamily("CMSY10")).toBe("helvetica");
});
