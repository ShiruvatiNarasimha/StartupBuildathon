import type { Metadata } from "next";
import { SourcesPage } from "@/components/demo/sources/sources-page";
import { sourcesCopy } from "@/content/demo/copy-insights";

export const metadata: Metadata = { title: sourcesCopy.title };

export default function Page() {
  return <SourcesPage />;
}
