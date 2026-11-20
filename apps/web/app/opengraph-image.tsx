import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { color } from "@ledgerline/tokens";
import { ImageResponse } from "next/og";
import { landing } from "@/content/landing";

export const alt = landing.hero.title;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Ledger paper: faint horizontal rules and one red margin line.
const RULE_GAP = 45;
const MARGIN_X = 72;

export default async function OpengraphImage() {
  // Static Archivo 600 at semi-condensed width (OFL), committed because next/og needs raw font
  // bytes and can't read variable-font axes.
  const font = await readFile(join(process.cwd(), "assets/fonts/Archivo-SemiBold-SemiCondensed.ttf"));

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: `64px 80px 60px ${MARGIN_X + 44}px`,
          background: color.paper,
          fontFamily: "Archivo",
          position: "relative",
        }}
      >
        {Array.from({ length: Math.floor(size.height / RULE_GAP) }, (_, i) => (
          <div
            key={i}
            style={{ position: "absolute", left: 0, right: 0, top: (i + 1) * RULE_GAP, height: 1, background: color.line, opacity: 0.7 }}
          />
        ))}
        <div style={{ position: "absolute", top: 0, bottom: 0, left: MARGIN_X, width: 2, background: color.signal }} />

        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <svg width="40" height="37" viewBox="0 0 24 22">
            {[24, 18, 12, 6].map((w, i) => (
              <rect key={w} x={(24 - w) / 2} y={i * 6} width={w} height={4} rx={1} fill={i === 3 ? color.signal : color.ink} />
            ))}
          </svg>
          <div style={{ fontSize: 36, color: color.ink, letterSpacing: "-0.02em" }}>{landing.common.brand}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 26, maxWidth: 940 }}>
          <div style={{ fontSize: 92, lineHeight: 0.98, color: color.ink, letterSpacing: "-0.02em" }}>{landing.hero.title}</div>
          <div style={{ fontSize: 30, color: color.body, letterSpacing: "-0.005em" }}>{landing.footer.tagline}</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Archivo", data: font, weight: 600, style: "normal" }],
    },
  );
}
