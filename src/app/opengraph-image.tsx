/**
 * @file src/app/opengraph-image.tsx
 * @desc The share image (Open Graph) for the whole site, drawn with Next's ImageResponse at
 *       export time.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
// One share image serves every locale, so its text is the English under "og" in seo.json.

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import SEO from "../../messages/en/seo.json";

// Built once at export time. Geist Mono (SIL OFL) is checked in under _og.

export const dynamic = "force-static";
export const alt = "Dokimasia: grade, fix and export your resume in your browser";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const BG = "#0f0e0d";
const FG = "#ecebe9";
const MUTED = "#a3a19d";

/**
 * One labelled score bar with its value and a verdict badge, drawn in the share image.
 * @param props.label - name of the score
 * @param props.value - score from 0 to 100, also the bar's fill width
 * @param props.color - color of the fill and the verdict badge
 * @param props.verdict - short word in the badge
 */
const Bar = ({
  label,
  value,
  color,
  verdict,
}: {
  label: string;
  value: number;
  color: string;
  verdict: string;
}) => {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 28, fontSize: 26 }}>
      <span style={{ width: 290, flexShrink: 0 }}>{label}</span>
      <span style={{ width: 48, flexShrink: 0, fontWeight: 600 }}>{value}</span>
      <div
        style={{ display: "flex", width: 540, flexShrink: 0, height: 16, background: "#3a3835" }}
      >
        <div style={{ width: `${value}%`, background: color }} />
      </div>
      <span
        style={{
          border: `2px solid ${color}`,
          color,
          width: 110,
          flexShrink: 0,
          display: "flex",
          justifyContent: "center",
          fontSize: 22,
        }}
      >
        {verdict}
      </span>
    </div>
  );
};

/**
 * Draw the share image: the product name, tagline and two sample score bars in Geist Mono.
 * @returns the image response
 */
const Image = async () => {
  const font = (w: number) => readFile(join(process.cwd(), `src/app/_og/geist-mono-${w}.ttf`));
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        padding: "64px 72px",
        background: BG,
        color: FG,
        fontFamily: "Geist Mono",
      }}
    >
      {/* i18n-ignore: the wordmark */}
      <div style={{ display: "flex", fontSize: 28, fontWeight: 600 }}>dokimasia</div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          marginTop: 56,
          fontSize: 64,
          fontWeight: 600,
          lineHeight: 1.1,
        }}
      >
        <span>{SEO.og.line1}</span>
        <span>{SEO.og.line2}</span>
      </div>
      <div style={{ marginTop: 22, fontSize: 28, color: MUTED }}>{SEO.og.sub}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 22, marginTop: 56 }}>
        <Bar label={SEO.og.professionalism} value={82} color="#4ade80" verdict="good" />
        <Bar label={SEO.og.hirability} value={58} color="#fbbf24" verdict="ok" />
      </div>
      <div style={{ display: "flex", marginTop: "auto", fontSize: 22, color: MUTED }}>
        {`dokimasia.cc · ${SEO.og.foot}`}
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "Geist Mono", data: await font(400), weight: 400 },
        { name: "Geist Mono", data: await font(600), weight: 600 },
      ],
    },
  );
};

export default Image;
