import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClusterDetail } from "@/components/demo/failures/cluster-detail";
import { CLUSTER_BASE, CLUSTER_IDS, type ClusterId } from "@/lib/demo/model";

export function generateStaticParams() {
  return CLUSTER_IDS.map((id) => ({ id }));
}

export const dynamicParams = false;

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: CLUSTER_BASE.find((c) => c.id === id)?.label ?? "Failure" };
}

export default async function ClusterPage({ params }: Props) {
  const { id } = await params;
  if (!(CLUSTER_IDS as readonly string[]).includes(id)) notFound();
  return <ClusterDetail id={id as ClusterId} />;
}
