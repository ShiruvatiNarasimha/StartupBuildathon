// Raw token values for code that can't read CSS variables: SVG charts, Shiki themes, OG images
// and Motion. tokens.css is the source of truth for styling. Keep the two in sync.

export const color = {
  ink: "#0E0F0C",
  ink2: "#1A1B18",
  ink3: "#262723",
  paper: "#FAFAF7",
  card: "#FFFFFF",
  wash: "#F2F2EE",
  line: "#E4E4DE",
  lineStrong: "#CDCDC5",
  body: "#4F514B",
  muted: "#666861",
  dataGrey: "#C2C3BB",
  signal: "#E2412D",
  signalText: "#BC2F1F",
  signalOnInk: "#FF7262",
  mist: "#A5A79F",
  lineOnInk: "rgba(255,255,255,0.1)",
} as const;

export const radius = {
  control: 8,
  card: 12,
  panel: 14,
} as const;

export type CubicBezier = [number, number, number, number];

// Motion values in seconds, the unit Motion expects.
export const motion = {
  dur: {
    micro: 0.15,
    base: 0.3,
    reveal: 0.6,
    story: 0.8,
  },
  ease: {
    out: [0.22, 1, 0.36, 1] as CubicBezier,
    inOut: [0.65, 0, 0.35, 1] as CubicBezier,
  },
  spring: {
    layout: { type: "spring", stiffness: 400, damping: 40 } as const,
  },
  stagger: 0.06,
  maxStaggered: 6,
} as const;
