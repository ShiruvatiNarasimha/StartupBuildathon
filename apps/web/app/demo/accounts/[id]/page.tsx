import type { Metadata } from "next";
import { AccountDetail } from "@/components/demo/accounts/account-detail";
import { featuredAccounts } from "@/content/demo/accounts";
import { getAccount } from "@/lib/demo/accounts";

// The hand-written accounts render statically; the other 1,850 render on first visit.
export function generateStaticParams() {
  return featuredAccounts.map((account) => ({ id: account.id }));
}

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: getAccount(id)?.name ?? id };
}

export default async function AccountPage({ params }: Props) {
  const { id } = await params;
  return <AccountDetail id={id} />;
}
