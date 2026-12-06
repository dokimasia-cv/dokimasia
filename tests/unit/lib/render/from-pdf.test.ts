/**
 * @file tests/unit/lib/render/from-pdf.test.ts
 * @desc Mapping uploaded PDF fonts to the nearest standard family.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { expect, test } from "vitest";
import { fontFamily } from "@/lib/render/from-pdf";

test("upload fonts map to the nearest standard family", () => {
  expect(fontFamily("UJPAAF+CMBX12")).toBe("times");
  expect(fontFamily("XCharter-Roman")).toBe("times");
  expect(fontFamily("ABCDEF+Calibri")).toBe("helvetica");
  expect(fontFamily("Courier-Bold")).toBe("courier");
  expect(fontFamily("CMSY10")).toBe("helvetica");
});
