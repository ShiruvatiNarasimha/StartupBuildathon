import { Archivo, IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";

// Headlines. Variable on weight and width; the type scale sets it semi-condensed. Preloaded
// because it paints the H1, which is the LCP element.
export const display = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
  variable: "--font-archivo",
});

// One variable file covers 400 (text), 500 (controls) and 600 (emphasis).
export const sans = IBM_Plex_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-plex-sans",
  preload: false,
});

export const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-plex-mono",
  preload: false,
});

export const fontVariables = `${display.variable} ${sans.variable} ${mono.variable}`;
