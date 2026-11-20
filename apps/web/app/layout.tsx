import type { Metadata } from "next";
import type { ReactNode } from "react";
import { MotionProvider } from "@/components/motion/motion-provider";
import { RevealObserver } from "@/components/motion/reveal-observer";
import { landing } from "@/content/landing";
import { headScript } from "@/lib/head-script";
import { siteUrl } from "@/lib/site";
import { fontVariables } from "./fonts";
import "./globals.css";

const { meta, common } = landing;

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: meta.title,
  description: meta.description,
  alternates: {
    canonical: "/",
    // Agents can ask for the page as Markdown.
    types: { "text/markdown": "/index.md" },
  },
  openGraph: {
    type: "website",
    url: "/",
    siteName: common.brand,
    title: meta.title,
    description: meta.description,
  },
  twitter: { card: "summary_large_image", title: meta.title, description: meta.description },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The head script sets classes and data attributes on <html> before hydration.
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: headScript }} />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only z-50 rounded-control bg-ink px-4 py-2 font-medium text-paper focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          {common.skipToContent}
        </a>
        <MotionProvider>{children}</MotionProvider>
        <RevealObserver />
        <div aria-hidden className="agent-scanline" />
      </body>
    </html>
  );
}
