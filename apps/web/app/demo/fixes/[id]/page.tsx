import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FixDetail } from "@/components/demo/fixes/fix-detail";
import { fixByNumber, fixes } from "@/content/demo/fixes";

// Every fix renders statically. #215 and #216 exist once drafted in the visitor's session;
// until then their pages say so.
export function generateStaticParams() {
  return fixes.map((fix) => ({ id: fix.number }));
}

export const dynamicParams = false;

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const fix = fixByNumber.get(id);
  return { title: fix ? `#${fix.number} ${fix.title}` : "Fix" };
}

export default async function FixPage({ params }: Props) {
  const { id } = await params;
  if (!fixByNumber.has(id)) notFound();
  return <FixDetail number={id} />;
}
