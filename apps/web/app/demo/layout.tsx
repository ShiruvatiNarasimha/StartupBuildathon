import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DemoShell } from "@/components/demo/shell/demo-shell";
import { demoCopy } from "@/content/demo/copy";

export const metadata: Metadata = {
  title: { default: demoCopy.meta.title, template: `%s · ${demoCopy.meta.title}` },
  description: demoCopy.meta.description,
  alternates: { canonical: "/demo" },
};

export default function DemoLayout({ children }: { children: ReactNode }) {
  return <DemoShell>{children}</DemoShell>;
}
