import type { Metadata } from "next";
import { FailuresList } from "@/components/demo/failures/failures-list";
import { demoCopy } from "@/content/demo/copy";

export const metadata: Metadata = { title: demoCopy.failures.title };

export default function FailuresPage() {
  return <FailuresList />;
}
