// proxy.ts rewrites "/?view=agent" here, so shared Agent View links render server-side while
// "/" itself stays static. Not indexed; the canonical page is "/".
import type { Metadata } from "next";
import { LandingPage } from "@/components/landing-page";

export const metadata: Metadata = {
  robots: { index: false, follow: true },
  alternates: { canonical: "/" },
};

export default function AgentViewPage() {
  return <LandingPage initialView="agent" />;
}
