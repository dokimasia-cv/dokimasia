/**
 * @file scripts/export/banner.tsx
 * @desc Renders the GitHub org banner (light and dark) and the org avatar for dokimasia-
 *       cv/.github. Usage: bun scripts/export/banner.tsx ../.github/profile
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";

const THEMES = {
  dark: {
    bg: "#0f0e0d",
    fg: "#e7e5e4",
    muted: "#a8a29e",
    line: "#3b3835",
    surface: "#1f1d1b",
    good: "#4ade80",
    ok: "#fbbf24",
    accent: "#7ab4fb",
  },
  light: {
    bg: "#fafaf9",
    fg: "#1c1917",
    muted: "#65605b",
    line: "#d6d3d1",
    surface: "#f0efed",
    good: "#15803d",
    ok: "#b45309",
    accent: "#1d4ed8",
  },
};
const SCORES: [string, number, "good" | "ok" | "accent"][] = [
  ["ats", 95, "good"],
  ["professionalism", 82, "good"],
  ["personality", 61, "accent"],
  ["hirability", 58, "ok"],
];
/**
 * Read one weight of the bundled Geist Mono font for the image renderer.
 * @param w - font weight, 400 or 600
 * @returns the TTF file contents
 */
const font = (w: number) =>
  readFileSync(join(import.meta.dir, `../../src/app/_og/geist-mono-${w}.ttf`));
const W = 1280,
  H = 320,
  SCALE = 2;
const TRACK = 170 * SCALE; // panel 440 minus padding, label and number columns

/**
 * The org banner: name, tagline and a panel of sample score bars, drawn in the given theme.
 * @param t - color set from THEMES
 * @returns the element to hand to ImageResponse
 */
const banner = (t: (typeof THEMES)["dark"]) => {
  return (
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        background: t.bg,
        color: t.fg,
        fontFamily: "Geist Mono",
        border: `2px solid ${t.line}`,
        padding: `${56 * SCALE}px ${64 * SCALE}px`,
        alignItems: "center",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", flexGrow: 1 }}>
        <div style={{ fontSize: 64 * SCALE, fontWeight: 600, letterSpacing: -2 * SCALE }}>
          dokimasia
        </div>
        <div style={{ marginTop: 14 * SCALE, fontSize: 22 * SCALE, color: t.muted }}>
          Resume grading backed by research.
        </div>
        <div style={{ fontSize: 22 * SCALE, color: t.muted }}>
          Runs in your browser. Nothing is uploaded.
        </div>
        <div
          style={{ display: "flex", marginTop: 28 * SCALE, fontSize: 18 * SCALE, color: t.accent }}
        >
          dokimasia.cc
        </div>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 16 * SCALE,
          width: 440 * SCALE,
          padding: 24 * SCALE,
          background: t.surface,
          border: `${SCALE}px solid ${t.line}`,
        }}
      >
        {SCORES.map(([label, v, tone]) => (
          <div key={label} style={{ display: "flex", alignItems: "center", fontSize: 17 * SCALE }}>
            <span style={{ width: 180 * SCALE, flexShrink: 0, color: t.muted }}>{label}</span>
            <span style={{ width: 40 * SCALE, flexShrink: 0, fontWeight: 600 }}>{v}</span>
            <div style={{ display: "flex", width: TRACK, height: 10 * SCALE, background: t.line }}>
              <div style={{ width: (TRACK * v) / 100, height: "100%", background: t[tone] }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const dest = process.argv[2] ?? ".";
mkdirSync(dest, { recursive: true });
const fonts = [
  { name: "Geist Mono", data: font(400), weight: 400 as const },
  { name: "Geist Mono", data: font(600), weight: 600 as const },
];
for (const [name, t] of Object.entries(THEMES)) {
  const png = await new ImageResponse(banner(t), {
    width: W * SCALE,
    height: H * SCALE,
    fonts,
  }).arrayBuffer();
  writeFileSync(join(dest, `banner-${name}.png`), Buffer.from(png));
  console.log(`wrote ${join(dest, `banner-${name}.png`)}`);
}

// Org avatar: the site icon (src/app/icon.svg) at 1024px, with room for GitHub's round crop.
const A = 1024 / 32;
const avatar = (
  <div
    style={{
      display: "flex",
      width: "100%",
      height: "100%",
      background: THEMES.dark.bg,
      position: "relative",
    }}
  >
    <div
      style={{
        position: "absolute",
        left: 9 * A - 1.5 * A,
        top: 9 * A - 1.5 * A,
        width: 15.5 * A,
        height: 17.5 * A,
        borderLeft: `${3 * A}px solid ${THEMES.dark.fg}`,
        borderTop: `${3 * A}px solid ${THEMES.dark.fg}`,
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 15 * A,
        top: 15 * A,
        width: 8 * A,
        height: 10 * A,
        background: THEMES.dark.accent,
      }}
    />
  </div>
);
writeFileSync(
  join(dest, "../avatar.png"),
  Buffer.from(await new ImageResponse(avatar, { width: 1024, height: 1024 }).arrayBuffer()),
);
console.log(`wrote ${join(dest, "../avatar.png")}`);
