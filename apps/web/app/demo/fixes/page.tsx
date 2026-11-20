import type { Metadata } from "next";
import { FixesList } from "@/components/demo/fixes/fixes-list";
import { demoCopy } from "@/content/demo/copy";

export const metadata: Metadata = { title: demoCopy.fixes.title };

export default function FixesPage() {
  return <FixesList />;
}
