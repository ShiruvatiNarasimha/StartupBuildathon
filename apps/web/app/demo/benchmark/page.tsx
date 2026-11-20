import type { Metadata } from "next";
import { BenchmarkPage } from "@/components/demo/benchmark/benchmark-page";
import { benchmarkCopy } from "@/content/demo/copy-insights";

export const metadata: Metadata = { title: benchmarkCopy.title };

export default function Page() {
  return <BenchmarkPage />;
}
