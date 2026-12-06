/**
 * @file tests/unit/lib/share/link.test.ts
 * @desc Share links round trip a resume and reject bad links.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { describe, expect, test } from "vitest";
import { SAMPLE_RESUME } from "@/data/sample-resume";
import { decodeShare, encodeShare } from "@/lib/share/link";
import { cleanResume } from "@/lib/store/guard";

describe("share links", () => {
  test("a resume survives the round trip", async () => {
    const link = await encodeShare(SAMPLE_RESUME);
    const back = await decodeShare(`#${link}`);
    expect(back).toEqual({ ok: true, resume: cleanResume(SAMPLE_RESUME) });
  });

  test("garbage, other hashes and cut-off links are refused", async () => {
    const link = await encodeShare(SAMPLE_RESUME);
    for (const bad of ["", "#grade", "v1.!!!", link.slice(0, link.length / 2)])
      expect((await decodeShare(bad)).ok).toBe(false);
  });

  test("a small link that inflates past the cap is refused", async () => {
    // Built by hand: encodeShare trims a resume before it compresses it.
    const json = new TextEncoder().encode(
      JSON.stringify({ basics: { summary: "a".repeat(2_000_000) } }),
    );
    const deflated = new Uint8Array(
      await new Response(
        new Blob([json]).stream().pipeThrough(new CompressionStream("deflate-raw")),
      ).arrayBuffer(),
    );
    const link = `v1.${Buffer.from(deflated).toString("base64url")}`;
    expect(link.length).toBeLessThan(60_000);
    expect((await decodeShare(link)).ok).toBe(false);
  });
});
