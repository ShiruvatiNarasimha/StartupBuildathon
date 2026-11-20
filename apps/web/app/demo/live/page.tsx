import type { Metadata } from "next";
import { Suspense } from "react";
import { LiveStream } from "@/components/demo/live/live-stream";
import { demoCopy } from "@/content/demo/copy";

export const metadata: Metadata = { title: demoCopy.live.title };

export default function LivePage() {
  // The stream reads its filters and the selected request from the URL.
  return (
    <Suspense>
      <LiveStream />
    </Suspense>
  );
}
