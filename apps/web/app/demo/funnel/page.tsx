import type { Metadata } from "next";
import { Suspense } from "react";
import { FunnelPage } from "@/components/demo/funnel/funnel-page";
import { funnelCopy } from "@/content/demo/copy-production";

export const metadata: Metadata = { title: funnelCopy.title };

export default function Page() {
  return (
    <Suspense>
      <FunnelPage />
    </Suspense>
  );
}
