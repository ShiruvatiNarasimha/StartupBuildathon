import type { Metadata } from "next";
import { Suspense } from "react";
import { RunDetail } from "@/components/demo/lab/run-detail";
import { labCopy } from "@/content/demo/copy-lab";
import { RUNS } from "@/lib/demo/lab";

// Nightly runs render statically. Runs started in the demo (413 and up) exist only in the
// visitor's session, so their pages render on demand and fill in on the client.
export function generateStaticParams() {
  return RUNS.map((run) => ({ run: String(run.id) }));
}

type Props = { params: Promise<{ run: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { run } = await params;
  return { title: labCopy.run.title(Number(run)) };
}

export default async function RunPage({ params }: Props) {
  const { run } = await params;
  return (
    <Suspense>
      <RunDetail id={Number(run)} />
    </Suspense>
  );
}
