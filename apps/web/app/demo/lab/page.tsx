import type { Metadata } from "next";
import { LabRuns } from "@/components/demo/lab/lab-runs";
import { labCopy } from "@/content/demo/copy-lab";

export const metadata: Metadata = { title: labCopy.title };

export default function LabPage() {
  return <LabRuns />;
}
