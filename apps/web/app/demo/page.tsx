import type { Metadata } from "next";
import { Overview } from "@/components/demo/overview/overview";
import { demoCopy } from "@/content/demo/copy";

export const metadata: Metadata = { title: demoCopy.overview.title };

export default function OverviewPage() {
  return <Overview />;
}
